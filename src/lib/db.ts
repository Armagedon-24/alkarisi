interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>
  run(): Promise<{ success: boolean }>
}

interface D1DatabaseBinding {
  prepare(query: string): D1PreparedStatement
}

type FilterValue =
  | string
  | number
  | boolean
  | Date
  | null
  | undefined
  | {
      equals?: string | number | boolean | Date | null
      in?: Array<string | number>
      contains?: string
      startsWith?: string
      endsWith?: string
      gt?: number | string | Date
      gte?: number | string | Date
      lt?: number | string | Date
      lte?: number | string | Date
      not?: string | number | boolean | Date | null
    }

type WhereInput = Record<string, FilterValue>
type OrderByInput = Record<string, 'asc' | 'desc'> | Array<Record<string, 'asc' | 'desc'>>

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

function getDb(): D1DatabaseBinding {
  const g = globalThis as unknown as {
    DB?: D1DatabaseBinding
    __env?: { DB?: D1DatabaseBinding }
    env?: { DB?: D1DatabaseBinding }
  }
  const procEnv = (process.env as unknown as { DB?: D1DatabaseBinding } | undefined)?.DB
  const binding = g.DB ?? g.__env?.DB ?? g.env?.DB ?? procEnv

  if (!binding || typeof binding.prepare !== 'function') {
    throw new Error('Cloudflare D1 "DB" binding bulunamadı. Settings -> Bindings kısmından DB ekleyin.')
  }
  return binding
}

function normalizeFilterPrimitive(val: unknown): unknown {
  if (val instanceof Date) return val.toISOString()
  if (typeof val === 'boolean') return val ? 1 : 0
  return val
}

function buildWhere(where?: WhereInput): { clause: string; params: unknown[] } {
  if (!where || Object.keys(where).length === 0) {
    return { clause: '', params: [] }
  }
  const parts: string[] = []
  const params: unknown[] = []

  for (const [key, val] of Object.entries(where)) {
    if (val === undefined) continue
    if (val === null) {
      parts.push(`"${key}" IS NULL`)
    } else if (typeof val === 'boolean' || typeof val === 'string' || typeof val === 'number' || val instanceof Date) {
      parts.push(`"${key}" = ?`)
      params.push(normalizeFilterPrimitive(val))
    } else if (typeof val === 'object' && !Array.isArray(val)) {
      const opObj = val as Record<string, unknown>
      if ('equals' in opObj) {
        if (opObj.equals === null) {
          parts.push(`"${key}" IS NULL`)
        } else {
          parts.push(`"${key}" = ?`)
          params.push(normalizeFilterPrimitive(opObj.equals))
        }
      }
      if ('not' in opObj) {
        if (opObj.not === null) {
          parts.push(`"${key}" IS NOT NULL`)
        } else {
          parts.push(`"${key}" != ?`)
          params.push(normalizeFilterPrimitive(opObj.not))
        }
      }
      if ('in' in opObj && Array.isArray(opObj.in) && opObj.in.length > 0) {
        const placeholders = opObj.in.map(() => '?').join(', ')
        parts.push(`"${key}" IN (${placeholders})`)
        params.push(...opObj.in.map(normalizeFilterPrimitive))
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
        params.push(normalizeFilterPrimitive(opObj.gt))
      }
      if ('gte' in opObj && opObj.gte !== undefined) {
        parts.push(`"${key}" >= ?`)
        params.push(normalizeFilterPrimitive(opObj.gte))
      }
      if ('lt' in opObj && opObj.lt !== undefined) {
        parts.push(`"${key}" < ?`)
        params.push(normalizeFilterPrimitive(opObj.lt))
      }
      if ('lte' in opObj && opObj.lte !== undefined) {
        parts.push(`"${key}" <= ?`)
        params.push(normalizeFilterPrimitive(opObj.lte))
      }
    }
  }

  return {
    clause: parts.length > 0 ? ` WHERE ${parts.join(' AND ')}` : '',
    params,
  }
}

function buildOrderBy(orderBy?: OrderByInput): string {
  if (!orderBy) return ''
  const items = Array.isArray(orderBy) ? orderBy : [orderBy]
  const parts: string[] = []
  for (const item of items) {
    for (const [col, dir] of Object.entries(item)) {
      if (dir === 'asc' || dir === 'desc') {
        parts.push(`"${col}" ${dir.toUpperCase()}`)
      }
    }
  }
  return parts.length > 0 ? ` ORDER BY ${parts.join(', ')}` : ''
}

function normalizeValue(val: unknown): unknown {
  if (val instanceof Date) return val.toISOString()
  if (typeof val === 'boolean') return val ? 1 : 0
  return val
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
    async findUnique(args: { where: WhereInput }): Promise<T | null> {
      const d1 = getDb()
      const { clause, params } = buildWhere(args.where)
      const row = await d1
        .prepare(`SELECT * FROM "${tableName}"${clause} LIMIT 1`)
        .bind(...params)
        .first<Record<string, unknown>>()
      return mapRow(row)
    },

    async findFirst(args?: {
      where?: WhereInput
      orderBy?: OrderByInput
    }): Promise<T | null> {
      const d1 = getDb()
      const { clause, params } = buildWhere(args?.where)
      const order = buildOrderBy(args?.orderBy)
      const row = await d1
        .prepare(`SELECT * FROM "${tableName}"${clause}${order} LIMIT 1`)
        .bind(...params)
        .first<Record<string, unknown>>()
      return mapRow(row)
    },

    async findMany(args?: {
      where?: WhereInput
      orderBy?: OrderByInput
      take?: number
      skip?: number
    }): Promise<T[]> {
      const d1 = getDb()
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
      for (const r of res.results ?? []) {
        const mapped = mapRow(r)
        if (mapped) rows.push(mapped)
      }
      return rows
    },

    async create(args: { data: Record<string, unknown> }): Promise<T> {
      const d1 = getDb()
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
      const values = keys.map((k) => normalizeValue(data[k]))
      const colsSql = keys.map((k) => `"${k}"`).join(', ')
      const placeholders = keys.map(() => '?').join(', ')

      await d1
        .prepare(`INSERT INTO "${tableName}" (${colsSql}) VALUES (${placeholders})`)
        .bind(...values)
        .run()

      return mapRow({ ...data }) ?? ({ ...data } as T)
    },

    async update(args: {
      where: WhereInput
      data: Record<string, unknown>
    }): Promise<T> {
      const d1 = getDb()
      const updateData: Record<string, unknown> = { ...args.data }
      if (tableName === 'SiteSetting') {
        updateData.updatedAt = nowIso()
      }

      const keys = Object.keys(updateData).filter((k) => updateData[k] !== undefined)
      const setSql = keys.map((k) => `"${k}" = ?`).join(', ')
      const setParams = keys.map((k) => normalizeValue(updateData[k]))

      const { clause, params: whereParams } = buildWhere(args.where)
      await d1
        .prepare(`UPDATE "${tableName}" SET ${setSql}${clause}`)
        .bind(...setParams, ...whereParams)
        .run()

      const updated = await d1
        .prepare(`SELECT * FROM "${tableName}"${clause} LIMIT 1`)
        .bind(...whereParams)
        .first<Record<string, unknown>>()

      return mapRow(updated) ?? ({ ...args.where, ...updateData } as T)
    },

    async upsert(args: {
      where: WhereInput
      update: Record<string, unknown>
      create: Record<string, unknown>
    }): Promise<T> {
      const existing = await this.findUnique({ where: args.where })
      if (existing) {
        return this.update({ where: args.where, data: args.update })
      }
      const mergedCreate = {
        ...args.create,
        ...(typeof args.where[pkColumn] === 'string' && !args.create[pkColumn]
          ? { [pkColumn]: args.where[pkColumn] }
          : {}),
      }
      return this.create({ data: mergedCreate })
    },

    async delete(args: { where: WhereInput }): Promise<T | null> {
      const d1 = getDb()
      const { clause, params } = buildWhere(args.where)
      const existing = await this.findUnique({ where: args.where })
      await d1
        .prepare(`DELETE FROM "${tableName}"${clause}`)
        .bind(...params)
        .run()
      return existing
    },

    async deleteMany(args?: { where?: WhereInput }): Promise<{ count: number }> {
      const d1 = getDb()
      const { clause, params } = buildWhere(args?.where)
      await d1
        .prepare(`DELETE FROM "${tableName}"${clause}`)
        .bind(...params)
        .run()
      return { count: 1 }
    },

    async count(args?: { where?: WhereInput }): Promise<number> {
      const d1 = getDb()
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
