import crypto from 'crypto'
import { getMySqlPool } from './pool'

type QueryResult<T = any> = { data: T | null; error: { message: string } | null; count?: number | null }

function sanitizeIdent(name: string): string {
  if (!/^[a-zA-Z0-9_]+$/.test(name)) {
    throw new Error(`Invalid SQL identifier: ${name}`)
  }
  return `\`${name}\``
}

function normalizeRow(row: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {}
  for (const [k, v] of Object.entries(row)) {
    if (typeof v === 'string' && (v.startsWith('{') || v.startsWith('['))) {
      try {
        out[k] = JSON.parse(v)
        continue
      } catch {
        // keep string
      }
    }
    out[k] = v
  }
  return out
}

function toSqlValue(v: any): any {
  if (v === undefined) return null
  if (v === null) return null
  if (typeof v === 'boolean') return v ? 1 : 0
  if (typeof v === 'object') return JSON.stringify(v)
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(v)) {
    return v.slice(0, 19).replace('T', ' ')
  }
  return v
}

class MySqlQueryBuilder implements PromiseLike<QueryResult> {
  private table: string
  private op: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select'
  private selectExpr = '*'
  private headOnly = false
  private wantCount = false
  private wheres: Array<{ sql: string; params: any[] }> = []
  private orderBys: string[] = []
  private limitNum: number | null = null
  private offsetNum = 0
  private singleMode: 'none' | 'single' | 'maybeSingle' = 'none'
  private payload: any = null

  constructor(table: string) {
    this.table = table
  }

  select(columns = '*', opts?: { count?: 'exact' | 'planned' | 'estimated'; head?: boolean }) {
    this.selectExpr = columns
    if (opts?.count) this.wantCount = true
    if (opts?.head) this.headOnly = true
    return this
  }

  insert(rows: any) {
    this.op = 'insert'
    this.payload = rows
    return this
  }

  update(values: Record<string, any>) {
    this.op = 'update'
    this.payload = values
    return this
  }

  upsert(rows: any) {
    this.op = 'upsert'
    this.payload = rows
    return this
  }

  delete() {
    this.op = 'delete'
    return this
  }

  eq(col: string, val: any) {
    this.wheres.push({ sql: `${sanitizeIdent(col)} = ?`, params: [toSqlValue(val)] })
    return this
  }

  neq(col: string, val: any) {
    this.wheres.push({ sql: `${sanitizeIdent(col)} != ?`, params: [toSqlValue(val)] })
    return this
  }

  gt(col: string, val: any) {
    this.wheres.push({ sql: `${sanitizeIdent(col)} > ?`, params: [toSqlValue(val)] })
    return this
  }

  gte(col: string, val: any) {
    this.wheres.push({ sql: `${sanitizeIdent(col)} >= ?`, params: [toSqlValue(val)] })
    return this
  }

  lt(col: string, val: any) {
    this.wheres.push({ sql: `${sanitizeIdent(col)} < ?`, params: [toSqlValue(val)] })
    return this
  }

  lte(col: string, val: any) {
    this.wheres.push({ sql: `${sanitizeIdent(col)} <= ?`, params: [toSqlValue(val)] })
    return this
  }

  ilike(col: string, val: string) {
    this.wheres.push({ sql: `LOWER(${sanitizeIdent(col)}) LIKE LOWER(?)`, params: [val] })
    return this
  }

  in(col: string, vals: any[]) {
    if (!vals || vals.length === 0) {
      this.wheres.push({ sql: '1 = 0', params: [] })
      return this
    }
    const placeholders = vals.map(() => '?').join(', ')
    this.wheres.push({ sql: `${sanitizeIdent(col)} IN (${placeholders})`, params: vals.map(toSqlValue) })
    return this
  }

  is(col: string, val: null | boolean) {
    if (val === null) {
      this.wheres.push({ sql: `${sanitizeIdent(col)} IS NULL`, params: [] })
    } else {
      this.wheres.push({ sql: `${sanitizeIdent(col)} = ?`, params: [val ? 1 : 0] })
    }
    return this
  }

  order(col: string, opts?: { ascending?: boolean }) {
    const dir = opts?.ascending === false ? 'DESC' : 'ASC'
    this.orderBys.push(`${sanitizeIdent(col)} ${dir}`)
    return this
  }

  limit(n: number) {
    this.limitNum = n
    return this
  }

  range(from: number, to: number) {
    this.offsetNum = from
    this.limitNum = Math.max(0, to - from + 1)
    return this
  }

  single() {
    this.singleMode = 'single'
    this.limitNum = 1
    return this
  }

  maybeSingle() {
    this.singleMode = 'maybeSingle'
    this.limitNum = 1
    return this
  }

  then<TResult1 = QueryResult, TResult2 = never>(
    onfulfilled?: ((value: QueryResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected)
  }

  private buildWhere() {
    if (this.wheres.length === 0) return { sql: '', params: [] as any[] }
    return {
      sql: ' WHERE ' + this.wheres.map((w) => w.sql).join(' AND '),
      params: this.wheres.flatMap((w) => w.params),
    }
  }

  private async hydrateRelations(rows: Record<string, any>[]) {
    if (rows.length === 0) return rows
    const pool = getMySqlPool()
    const expr = this.selectExpr

    if (this.table === 'products') {
      const ids = rows.map((r) => r.id).filter(Boolean)
      if (ids.length === 0) return rows
      const ph = ids.map(() => '?').join(', ')

      let imagesByProduct: Record<string, any[]> = {}
      if (expr.includes('product_images')) {
        const [imgRows] = await pool.query<any[]>(
          `SELECT * FROM \`product_images\` WHERE \`product_id\` IN (${ph}) ORDER BY \`sort_order\` ASC`,
          ids
        )
        for (const r of imgRows.map(normalizeRow)) {
          ;(imagesByProduct[r.product_id] ||= []).push(r)
        }
      }

      let variantsByProduct: Record<string, any[]> = {}
      if (expr.includes('product_variants')) {
        const [varRows] = await pool.query<any[]>(
          `SELECT * FROM \`product_variants\` WHERE \`product_id\` IN (${ph}) ORDER BY \`sort_order\` ASC`,
          ids
        )
        for (const r of varRows.map(normalizeRow)) {
          ;(variantsByProduct[r.product_id] ||= []).push(r)
        }
      }

      let categoriesById: Record<string, any> = {}
      if (expr.includes('categories')) {
        const catIds = Array.from(new Set(rows.map((r) => r.category_id).filter(Boolean)))
        if (catIds.length > 0) {
          const cph = catIds.map(() => '?').join(', ')
          const [catRows] = await pool.query<any[]>(
            `SELECT * FROM \`categories\` WHERE \`id\` IN (${cph})`,
            catIds
          )
          for (const c of catRows.map(normalizeRow)) {
            categoriesById[c.id] = c
          }
        }
      }

      for (const r of rows) {
        if (expr.includes('product_images')) r.images = imagesByProduct[r.id] || []
        if (expr.includes('product_variants')) r.variants = variantsByProduct[r.id] || []
        if (expr.includes('categories')) r.category = categoriesById[r.category_id] || null
      }
    }

    return rows
  }

  private async execute(): Promise<QueryResult> {
    try {
      const pool = getMySqlPool()
      const tbl = sanitizeIdent(this.table)

      if (this.op === 'insert' || this.op === 'upsert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload]
        const inserted: any[] = []
        for (const raw of items) {
          const row = { id: raw.id || crypto.randomUUID(), ...raw }
          const cols = Object.keys(row).map(sanitizeIdent)
          const vals = Object.values(row).map(toSqlValue)
          const ph = vals.map(() => '?').join(', ')
          if (this.op === 'upsert') {
            const updates = Object.keys(row)
              .filter((k) => k !== 'id')
              .map((k) => `${sanitizeIdent(k)} = VALUES(${sanitizeIdent(k)})`)
              .join(', ')
            await pool.query(
              `INSERT INTO ${tbl} (${cols.join(', ')}) VALUES (${ph})${updates ? ` ON DUPLICATE KEY UPDATE ${updates}` : ''}`,
              vals
            )
          } else {
            await pool.query(`INSERT INTO ${tbl} (${cols.join(', ')}) VALUES (${ph})`, vals)
          }
          inserted.push(row)
        }
        const resData = this.singleMode !== 'none' ? inserted[0] || null : inserted
        return { data: resData, error: null }
      }

      if (this.op === 'update') {
        const { sql: whereSql, params: whereParams } = this.buildWhere()
        const entries = Object.entries(this.payload || {})
        if (entries.length === 0) return { data: null, error: null }
        const setSql = entries.map(([k]) => `${sanitizeIdent(k)} = ?`).join(', ')
        const setParams = entries.map(([, v]) => toSqlValue(v))
        await pool.query(`UPDATE ${tbl} SET ${setSql}${whereSql}`, [...setParams, ...whereParams])
        const [rows] = await pool.query<any[]>(`SELECT * FROM ${tbl}${whereSql}`, whereParams)
        const normalized = rows.map(normalizeRow)
        return { data: this.singleMode !== 'none' ? normalized[0] || null : normalized, error: null }
      }

      if (this.op === 'delete') {
        const { sql: whereSql, params: whereParams } = this.buildWhere()
        await pool.query(`DELETE FROM ${tbl}${whereSql}`, whereParams)
        return { data: null, error: null }
      }

      // SELECT
      const { sql: whereSql, params: whereParams } = this.buildWhere()
      let count: number | null = null
      if (this.wantCount || this.headOnly) {
        const [cRows] = await pool.query<any[]>(`SELECT COUNT(*) AS cnt FROM ${tbl}${whereSql}`, whereParams)
        count = Number(cRows[0]?.cnt || 0)
        if (this.headOnly) return { data: null, error: null, count }
      }

      const orderSql = this.orderBys.length > 0 ? ` ORDER BY ${this.orderBys.join(', ')}` : ''
      const limitSql =
        this.limitNum !== null ? ` LIMIT ${Number(this.limitNum)} OFFSET ${Number(this.offsetNum)}` : ''
      const [rows] = await pool.query<any[]>(`SELECT * FROM ${tbl}${whereSql}${orderSql}${limitSql}`, whereParams)
      const hydrated = await this.hydrateRelations(rows.map(normalizeRow))

      if (this.singleMode === 'single') {
        if (!hydrated[0]) return { data: null, error: { message: 'Row not found' }, count }
        return { data: hydrated[0], error: null, count }
      }
      if (this.singleMode === 'maybeSingle') {
        return { data: hydrated[0] || null, error: null, count }
      }
      return { data: hydrated, error: null, count }
    } catch (err: any) {
      return { data: null, error: { message: err?.message || String(err) } }
    }
  }
}

export function createMySqlClient() {
  return {
    from(table: string) {
      return new MySqlQueryBuilder(table)
    },
    auth: {
      async getUser() {
        return { data: { user: null }, error: null }
      },
      async getSession() {
        return { data: { session: null }, error: null }
      },
      async signOut() {
        return { error: null }
      },
    },
  }
}
