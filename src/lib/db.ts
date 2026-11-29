interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>
  run(): Promise<{ success: boolean }>
}

interface D1DatabaseBinding {
  prepare(query: string): D1PreparedStatement
}

type PrimitiveFilter = string | number | boolean | Date | null | undefined

type FieldFilter =
  | PrimitiveFilter
  | {
      equals?: PrimitiveFilter
      in?: Array<string | number | boolean>
      notIn?: Array<string | number | boolean>
      contains?: string
      startsWith?: string
      endsWith?: string
      gt?: number | string | Date
      gte?: number | string | Date
      lt?: number | string | Date
      lte?: number | string | Date
      not?: PrimitiveFilter | { equals?: PrimitiveFilter; in?: Array<string | number | boolean> }
      mode?: 'default' | 'insensitive'
    }

type WhereInput = Record<string, unknown> & {
  AND?: WhereInput | WhereInput[]
  OR?: WhereInput[]
  NOT?: WhereInput | WhereInput[]
}

type OrderByItem = Record<string, 'asc' | 'desc' | { sort: 'asc' | 'desc'; nulls?: 'first' | 'last' }>
type OrderByInput = OrderByItem | OrderByItem[]

export interface HintCodeRow extends Record<string, unknown> {
  id: string
  code: string
  groupName: string
  source: string
  note: string | null
  used: boolean
  usedAt: string | Date | null
  createdAt: string | Date
}

export interface TalismanRow extends Record<string, unknown> {
  id: string
  code: string
  groupName: string
  omen: string
  bonusMin: number
  used: boolean
  usedAt: string | Date | null
  createdAt: string | Date
}

export interface GameSessionRow extends Record<string, unknown> {
  id: string
  groupName: string
  durationSec: number
  stageReached: number
  solved: boolean
  solvedAt: string | Date | null
  createdAt: string | Date
}

export interface FortuneLogRow extends Record<string, unknown> {
  id: string
  groupName: string
  omen: string
  createdAt: string | Date
}

export interface SiteSettingRow extends Record<string, unknown> {
  key: string
  value: string
  updatedAt: string | Date
}

export interface AppointmentRow extends Record<string, unknown> {
  id: string
  groupName: string
  phone: string
  partySize: number
  preferredAt: string
  note: string | null
  status: string
  createdAt: string | Date
}

export interface GoogleReviewRow extends Record<string, unknown> {
  id: string
  author: string
  rating: number
  text: string
  dateLabel: string
  visible: boolean
  sortOrder: number
  createdAt: string | Date
}

export interface WhisperRow extends Record<string, unknown> {
  id: string
  text: string
  visible: boolean
  createdAt: string | Date
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 24)
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
}

function nowIso(): string {
  return new Date().toISOString()
}

function isD1Binding(val: unknown): val is D1DatabaseBinding {
  return Boolean(val && typeof (val as D1DatabaseBinding).prepare === 'function')
}

async function getDb(): Promise<D1DatabaseBinding> {
  try {
    const pkgName = '@opennextjs/cloudflare'
    const mod = (await import(/* webpackIgnore: true */ pkgName)) as {
      getCloudflareContext?: (opts?: { async?: boolean }) =>
        | Promise<{ env?: Record<string, unknown> }>
        | { env?: Record<string, unknown> }
    }
    if (typeof mod.getCloudflareContext === 'function') {
      const ctx = await mod.getCloudflareContext({ async: true })
      const cfDb = ctx?.env?.DB ?? ctx?.env?.['Veritabanı'] ?? ctx?.env?.['veritabanı']
      if (isD1Binding(cfDb)) {
        return cfDb
      }
    }
  } catch {
    // OpenNext bağlamı yoksa fallback kaynaklara bak
  }

  const g = globalThis as unknown as Record<string, unknown>
  const procEnv = (process.env ?? {}) as Record<string, unknown>

  const candidates: unknown[] = [
    g.DB,
    g['Veritabanı'],
    g['veritabanı'],
    (g.__env as Record<string, unknown> | undefined)?.DB,
    (g.__env as Record<string, unknown> | undefined)?.['Veritabanı'],
    (g.__cloudflareEnv as Record<string, unknown> | undefined)?.DB,
    (g.__cloudflareEnv as Record<string, unknown> | undefined)?.['Veritabanı'],
    (g.env as Record<string, unknown> | undefined)?.DB,
    (g.env as Record<string, unknown> | undefined)?.['Veritabanı'],
    ((g.__next_require__ as Record<string, unknown> | undefined)?.env as Record<string, unknown> | undefined)?.DB,
    procEnv.DB,
    procEnv['Veritabanı'],
  ]

  for (const c of candidates) {
    if (isD1Binding(c)) {
      return c
    }
  }

  for (const val of Object.values(g)) {
    if (val && typeof val === 'object') {
      const obj = val as Record<string, unknown>
      if (isD1Binding(obj.DB)) return obj.DB
      if (obj['Veritabanı'] && isD1Binding(obj['Veritabanı'])) return obj['Veritabanı'] as D1DatabaseBinding
      if (obj.env && typeof obj.env === 'object' && isD1Binding((obj.env as Record<string, unknown>).DB)) {
        return (obj.env as Record<string, unknown>).DB as D1DatabaseBinding
      }
    }
  }

  throw new Error('Cloudflare D1 "DB" binding bulunamadı. Settings -> Bindings kısmından DB ekleyin.')
}

function normalizePrimitive(val: unknown): unknown {
  if (val instanceof Date) return val.toISOString()
  if (typeof val === 'boolean') return val ? 1 : 0
  return val
}

function buildFieldCondition(
  key: string,
  val: FieldFilter,
  parts: string[],
  params: unknown[]
): void {
  if (val === undefined) return

  if (val === null) {
    parts.push(`"${key}" IS NULL`)
    return
  }

  if (
    typeof val === 'boolean' ||
    typeof val === 'string' ||
    typeof val === 'number' ||
    val instanceof Date
  ) {
    parts.push(`"${key}" = ?`)
    params.push(normalizePrimitive(val))
    return
  }

  if (typeof val === 'object' && !Array.isArray(val)) {
    const opObj = val as Record<string, unknown>

    if ('equals' in opObj) {
      if (opObj.equals === null) {
        parts.push(`"${key}" IS NULL`)
      } else {
        parts.push(`"${key}" = ?`)
        params.push(normalizePrimitive(opObj.equals))
      }
    }

    if ('not' in opObj) {
      if (opObj.not === null) {
        parts.push(`"${key}" IS NOT NULL`)
      } else if (typeof opObj.not === 'object' && opObj.not !== null && !Array.isArray(opObj.not)) {
        const notInner = opObj.not as Record<string, unknown>
        if ('equals' in notInner) {
          if (notInner.equals === null) {
            parts.push(`"${key}" IS NOT NULL`)
          } else {
            parts.push(`"${key}" != ?`)
            params.push(normalizePrimitive(notInner.equals))
          }
        }
        if ('in' in notInner && Array.isArray(notInner.in) && notInner.in.length > 0) {
          const placeholders = notInner.in.map(() => '?').join(', ')
          parts.push(`"${key}" NOT IN (${placeholders})`)
          params.push(...notInner.in.map(normalizePrimitive))
        }
      } else {
        parts.push(`"${key}" != ?`)
        params.push(normalizePrimitive(opObj.not))
      }
    }

    if ('in' in opObj && Array.isArray(opObj.in)) {
      if (opObj.in.length === 0) {
        parts.push('1 = 0')
      } else {
        const placeholders = opObj.in.map(() => '?').join(', ')
        parts.push(`"${key}" IN (${placeholders})`)
        params.push(...opObj.in.map(normalizePrimitive))
      }
    }

    if ('notIn' in opObj && Array.isArray(opObj.notIn) && opObj.notIn.length > 0) {
      const placeholders = opObj.notIn.map(() => '?').join(', ')
      parts.push(`"${key}" NOT IN (${placeholders})`)
      params.push(...opObj.notIn.map(normalizePrimitive))
    }

    if ('contains' in opObj && typeof opObj.contains === 'string') {
      parts.push(`"${key}" LIKE ?`)
      params.push(`%${opObj.contains}%`)
    }

    if ('startsWith' in opObj && typeof opObj.startsWith === 'string') {
      parts.push(`"${key}" LIKE ?`)
      params.push(`${opObj.startsWith}%`)
    }

    if ('endsWith' in opObj && typeof opObj.endsWith === 'string') {
      parts.push(`"${key}" LIKE ?`)
      params.push(`%${opObj.endsWith}`)
    }

    if ('gt' in opObj && opObj.gt !== undefined) {
      parts.push(`"${key}" > ?`)
      params.push(normalizePrimitive(opObj.gt))
    }

    if ('gte' in opObj && opObj.gte !== undefined) {
      parts.push(`"${key}" >= ?`)
      params.push(normalizePrimitive(opObj.gte))
    }

    if ('lt' in opObj && opObj.lt !== undefined) {
      parts.push(`"${key}" < ?`)
      params.push(normalizePrimitive(opObj.lt))
    }

    if ('lte' in opObj && opObj.lte !== undefined) {
      parts.push(`"${key}" <= ?`)
      params.push(normalizePrimitive(opObj.lte))
    }
  }
}

function buildWhereParts(where?: WhereInput): { conditions: string[]; params: unknown[] } {
  const conditions: string[] = []
  const params: unknown[] = []
  if (!where || Object.keys(where).length === 0) {
    return { conditions, params }
  }

  for (const [key, val] of Object.entries(where)) {
    if (val === undefined) continue

    if (key === 'AND') {
      const list = Array.isArray(val) ? val : [val as WhereInput]
      const subConds: string[] = []
      for (const item of list) {
        const sub = buildWhereParts(item)
        if (sub.conditions.length > 0) {
          subConds.push(`(${sub.conditions.join(' AND ')})`)
          params.push(...sub.params)
        }
      }
      if (subConds.length > 0) {
        conditions.push(`(${subConds.join(' AND ')})`)
      }
      continue
    }

    if (key === 'OR' && Array.isArray(val)) {
      const subConds: string[] = []
      for (const item of val as WhereInput[]) {
        const sub = buildWhereParts(item)
        if (sub.conditions.length > 0) {
          subConds.push(`(${sub.conditions.join(' AND ')})`)
          params.push(...sub.params)
        }
      }
      if (subConds.length > 0) {
        conditions.push(`(${subConds.join(' OR ')})`)
      }
      continue
    }

    if (key === 'NOT') {
      const list = Array.isArray(val) ? val : [val as WhereInput]
      const subConds: string[] = []
      for (const item of list) {
        const sub = buildWhereParts(item)
        if (sub.conditions.length > 0) {
          subConds.push(`NOT (${sub.conditions.join(' AND ')})`)
          params.push(...sub.params)
        }
      }
      if (subConds.length > 0) {
        conditions.push(`(${subConds.join(' AND ')})`)
      }
      continue
    }

    buildFieldCondition(key, val as FieldFilter, conditions, params)
  }

  return { conditions, params }
}

function buildWhere(where?: WhereInput): { clause: string; params: unknown[] } {
  const { conditions, params } = buildWhereParts(where)
  return {
    clause: conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '',
    params,
  }
}

function buildOrderBy(orderBy?: OrderByInput): string {
  if (!orderBy) return ''
  const items = Array.isArray(orderBy) ? orderBy : [orderBy]
  const parts: string[] = []

  for (const item of items) {
    if (!item || typeof item !== 'object') continue
    for (const [col, dir] of Object.entries(item)) {
      if (dir === 'asc' || dir === 'desc') {
        parts.push(`"${col}" ${dir.toUpperCase()}`)
      } else if (dir && typeof dir === 'object' && 'sort' in dir) {
        const sortDir = dir.sort === 'desc' ? 'DESC' : 'ASC'
        const nullsSql =
          dir.nulls === 'first'
            ? ' NULLS FIRST'
            : dir.nulls === 'last'
              ? ' NULLS LAST'
              : ''
        parts.push(`"${col}" ${sortDir}${nullsSql}`)
      }
    }
  }

  return parts.length > 0 ? ` ORDER BY ${parts.join(', ')}` : ''
}

function applySelect<T extends Record<string, unknown>>(
  row: T,
  select?: Record<string, boolean>,
  include?: Record<string, boolean>
): Partial<T> {
  if (select && Object.keys(select).length > 0) {
    const picked: Record<string, unknown> = {}
    for (const [k, enabled] of Object.entries(select)) {
      if (enabled && k in row) {
        picked[k] = row[k]
      }
    }
    return picked as Partial<T>
  }
  void include
  return row
}

function createModelDelegate<T extends Record<string, unknown> = Record<string, unknown>>(
  tableName: string,
  pkColumn = 'id',
  boolFields: string[] = []
) {
  const mapRow = (row: Record<string, unknown> | null): T | null => {
    if (!row) return null
    const copy: Record<string, unknown> = { ...row }
    for (const field of boolFields) {
      if (field in copy) {
        copy[field] = Boolean(copy[field])
      }
    }
    return copy as T
  }

  return {
    async findUnique(args: {
      where: WhereInput
      select?: Record<string, boolean>
      include?: Record<string, boolean>
    }): Promise<T | null> {
      const d1 = await getDb()
      const { clause, params } = buildWhere(args.where)
      const row = await d1
        .prepare(`SELECT * FROM "${tableName}"${clause} LIMIT 1`)
        .bind(...params)
        .first<Record<string, unknown>>()
      const mapped = mapRow(row)
      if (!mapped) return null
      return applySelect(mapped, args.select, args.include) as T
    },

    async findUniqueOrThrow(args: {
      where: WhereInput
      select?: Record<string, boolean>
      include?: Record<string, boolean>
    }): Promise<T> {
      const item = await this.findUnique(args)
      if (!item) {
        throw new Error(`${tableName} kaydı bulunamadı.`)
      }
      return item
    },

    async findFirst(args?: {
      where?: WhereInput
      orderBy?: OrderByInput
      select?: Record<string, boolean>
      include?: Record<string, boolean>
    }): Promise<T | null> {
      const d1 = await getDb()
      const { clause, params } = buildWhere(args?.where)
      const order = buildOrderBy(args?.orderBy)
      const row = await d1
        .prepare(`SELECT * FROM "${tableName}"${clause}${order} LIMIT 1`)
        .bind(...params)
        .first<Record<string, unknown>>()
      const mapped = mapRow(row)
      if (!mapped) return null
      return applySelect(mapped, args?.select, args?.include) as T
    },

    async findMany(args?: {
      where?: WhereInput
      orderBy?: OrderByInput
      take?: number
      skip?: number
      distinct?: string | string[]
      select?: Record<string, boolean>
      include?: Record<string, boolean>
    }): Promise<T[]> {
      const d1 = await getDb()
      const { clause, params } = buildWhere(args?.where)
      const order = buildOrderBy(args?.orderBy)
      let sql = `SELECT * FROM "${tableName}"${clause}${order}`
      const bindParams = [...params]

      if (typeof args?.take === 'number') {
        sql += ' LIMIT ?'
        bindParams.push(args.take)
        if (typeof args?.skip === 'number') {
          sql += ' OFFSET ?'
          bindParams.push(args.skip)
        }
      }

      const res = await d1
        .prepare(sql)
        .bind(...bindParams)
        .all<Record<string, unknown>>()

      const rows: T[] = []
      const seenDistinct = new Set<string>()
      const distinctCols = Array.isArray(args?.distinct)
        ? args.distinct
        : args?.distinct
          ? [args.distinct]
          : []

      for (const r of res.results ?? []) {
        const mapped = mapRow(r)
        if (!mapped) continue

        if (distinctCols.length > 0) {
          const sig = distinctCols.map((c) => String(mapped[c] ?? '')).join('::')
          if (seenDistinct.has(sig)) continue
          seenDistinct.add(sig)
        }

        rows.push(applySelect(mapped, args?.select, args?.include) as T)
      }

      return rows
    },

    async create(args: {
      data: Record<string, unknown>
      select?: Record<string, boolean>
      include?: Record<string, boolean>
    }): Promise<T> {
      const d1 = await getDb()
      const data: Record<string, unknown> = { ...args.data }
      if (pkColumn === 'id' && !data.id) {
        data.id = createId()
      }
      if (!data.createdAt && tableName !== 'SiteSetting') {
        data.createdAt = nowIso()
      }
      if (tableName === 'SiteSetting' && !data.updatedAt) {
        data.updatedAt = nowIso()
      }

      const keys = Object.keys(data).filter((k) => data[k] !== undefined)
      const values = keys.map((k) => normalizePrimitive(data[k]))
      const colsSql = keys.map((k) => `"${k}"`).join(', ')
      const placeholders = keys.map(() => '?').join(', ')

      await d1
        .prepare(`INSERT INTO "${tableName}" (${colsSql}) VALUES (${placeholders})`)
        .bind(...values)
        .run()

      const mapped = mapRow({ ...data }) ?? ({ ...data } as T)
      return applySelect(mapped, args.select, args.include) as T
    },

    async createMany(args: {
      data: Array<Record<string, unknown>>
      skipDuplicates?: boolean
    }): Promise<{ count: number }> {
      let count = 0
      for (const item of args.data) {
        try {
          await this.create({ data: item })
          count += 1
        } catch (err) {
          if (!args.skipDuplicates) throw err
        }
      }
      return { count }
    },

    async update(args: {
      where: WhereInput
      data: Record<string, unknown>
      select?: Record<string, boolean>
      include?: Record<string, boolean>
    }): Promise<T> {
      const d1 = await getDb()
      const updateData: Record<string, unknown> = { ...args.data }
      if (tableName === 'SiteSetting') {
        updateData.updatedAt = nowIso()
      }

      const keys = Object.keys(updateData).filter((k) => updateData[k] !== undefined)
      const setSql = keys.map((k) => `"${k}" = ?`).join(', ')
      const setParams = keys.map((k) => normalizePrimitive(updateData[k]))

      const { clause, params: whereParams } = buildWhere(args.where)
      await d1
        .prepare(`UPDATE "${tableName}" SET ${setSql}${clause}`)
        .bind(...setParams, ...whereParams)
        .run()

      const updated = await d1
        .prepare(`SELECT * FROM "${tableName}"${clause} LIMIT 1`)
        .bind(...whereParams)
        .first<Record<string, unknown>>()

      const mapped = mapRow(updated) ?? ({ ...args.where, ...updateData } as T)
      return applySelect(mapped, args.select, args.include) as T
    },

    async updateMany(args: {
      where?: WhereInput
      data: Record<string, unknown>
    }): Promise<{ count: number }> {
      const d1 = await getDb()
      const updateData: Record<string, unknown> = { ...args.data }
      if (tableName === 'SiteSetting') {
        updateData.updatedAt = nowIso()
      }

      const keys = Object.keys(updateData).filter((k) => updateData[k] !== undefined)
      if (keys.length === 0) return { count: 0 }

      const setSql = keys.map((k) => `"${k}" = ?`).join(', ')
      const setParams = keys.map((k) => normalizePrimitive(updateData[k]))
      const { clause, params: whereParams } = buildWhere(args.where)

      await d1
        .prepare(`UPDATE "${tableName}" SET ${setSql}${clause}`)
        .bind(...setParams, ...whereParams)
        .run()

      return { count: 1 }
    },

    async upsert(args: {
      where: WhereInput
      update: Record<string, unknown>
      create: Record<string, unknown>
      select?: Record<string, boolean>
      include?: Record<string, boolean>
    }): Promise<T> {
      const existing = await this.findUnique({ where: args.where })
      if (existing) {
        return this.update({
          where: args.where,
          data: args.update,
          select: args.select,
          include: args.include,
        })
      }
      const mergedCreate = {
        ...args.create,
        ...(typeof args.where[pkColumn] === 'string' && !args.create[pkColumn]
          ? { [pkColumn]: args.where[pkColumn] }
          : {}),
      }
      return this.create({
        data: mergedCreate,
        select: args.select,
        include: args.include,
      })
    },

    async delete(args: {
      where: WhereInput
      select?: Record<string, boolean>
      include?: Record<string, boolean>
    }): Promise<T | null> {
      const d1 = await getDb()
      const { clause, params } = buildWhere(args.where)
      const existing = await this.findUnique({ where: args.where })
      await d1
        .prepare(`DELETE FROM "${tableName}"${clause}`)
        .bind(...params)
        .run()
      if (!existing) return null
      return applySelect(existing, args.select, args.include) as T
    },

    async deleteMany(args?: { where?: WhereInput }): Promise<{ count: number }> {
      const d1 = await getDb()
      const { clause, params } = buildWhere(args?.where)
      await d1
        .prepare(`DELETE FROM "${tableName}"${clause}`)
        .bind(...params)
        .run()
      return { count: 1 }
    },

    async count(args?: { where?: WhereInput }): Promise<number> {
      const d1 = await getDb()
      const { clause, params } = buildWhere(args?.where)
      const row = await d1
        .prepare(`SELECT COUNT(*) as cnt FROM "${tableName}"${clause}`)
        .bind(...params)
        .first<{ cnt: number }>()
      return Number(row?.cnt ?? 0)
    },
  }
}

export const db = {
  hintCode: createModelDelegate<HintCodeRow>('HintCode', 'id', ['used']),
  talisman: createModelDelegate<TalismanRow>('Talisman', 'id', ['used']),
  gameSession: createModelDelegate<GameSessionRow>('GameSession', 'id', ['solved']),
  fortuneLog: createModelDelegate<FortuneLogRow>('FortuneLog', 'id', []),
  siteSetting: createModelDelegate<SiteSettingRow>('SiteSetting', 'key', []),
  appointment: createModelDelegate<AppointmentRow>('Appointment', 'id', []),
  googleReview: createModelDelegate<GoogleReviewRow>('GoogleReview', 'id', ['visible']),
  whisper: createModelDelegate<WhisperRow>('Whisper', 'id', ['visible']),
} as const
