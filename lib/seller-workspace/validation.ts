export type Schema = {
  $ref?: string; type?: string; enum?: (string | number)[]; required?: string[]
  properties?: Record<string, Schema>; items?: Schema; additionalProperties?: boolean | Schema
  minimum?: number; maximum?: number; exclusiveMinimum?: boolean | number; exclusiveMaximum?: boolean | number; minLength?: number; maxLength?: number; format?: string
}
export const isObject = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)
export function resolveSchema(schema: Schema, schemas: Record<string, Schema>): Schema {
  return schema.$ref ? schemas[schema.$ref.split('/').at(-1)!] ?? {} : schema
}

/** Only documented response fields cross the BFF boundary. */
export function projectContract(value: unknown, input: Schema, schemas: Record<string,Schema>): unknown {
  if (value===null||value===undefined) return value
  const schema=resolveSchema(input,schemas)
  if(schema.type==='array'&&Array.isArray(value))return value.map(item=>projectContract(item,schema.items??{},schemas))
  if(schema.type==='object'&&isObject(value))return Object.fromEntries(Object.entries(value).flatMap(([key,item])=>{
    if(['__proto__','prototype','constructor'].includes(key))return[]
    const property=schema.properties?.[key]??(typeof schema.additionalProperties==='object'?schema.additionalProperties:undefined)
    return property?[[key,projectContract(item,property,schemas)]]:schema.additionalProperties===true?[[key,item]]:[]
  }))
  return value
}

export function validateContract(value: unknown, input: Schema, schemas: Record<string, Schema>, strict = true, path = 'Form', depth = 0): string | null {
  if (depth > 12) return 'Form is too deeply nested.'
  const schema = resolveSchema(input, schemas)
  if (value === null || value === undefined) return strict ? `${path} is required.` : null
  if (schema.enum && !schema.enum.includes(value as string)) return `${path} has an invalid choice.`
  switch (schema.type) {
    case 'object': {
      if (!isObject(value)) return `${path} must be an object.`
      for (const key of strict ? schema.required ?? [] : []) if (value[key] === undefined || value[key] === null || value[key] === '') return `${key} is required.`
      for (const [key, item] of Object.entries(value)) {
        if (['__proto__', 'prototype', 'constructor'].includes(key)) return 'Invalid field.'
        const property = schema.properties?.[key]
        if (!property) {
          if (strict && schema.additionalProperties !== true && typeof schema.additionalProperties !== 'object') return `Unexpected field: ${key}.`
          if (typeof schema.additionalProperties === 'object') { const error = validateContract(item, schema.additionalProperties, schemas, strict, key, depth + 1); if (error) return error }
          continue
        }
        if (item === undefined) continue
        const error = validateContract(item, property, schemas, strict, key, depth + 1)
        if (error) return error
      }
      return null
    }
    case 'array':
      if (!Array.isArray(value) || value.length > 10000) return `${path} must be a list.`
      for (const item of value) { const error = validateContract(item, schema.items ?? {}, schemas, strict, path, depth + 1); if (error) return error }
      return null
    case 'integer':
    case 'number':
      if (typeof value !== 'number' || !Number.isFinite(value) || schema.type === 'integer' && !Number.isSafeInteger(value)) return `${path} must be a valid number.`
      if (schema.minimum !== undefined && value < schema.minimum || schema.maximum !== undefined && value > schema.maximum) return `${path} is outside the allowed range.`
      if (schema.exclusiveMinimum === true && schema.minimum !== undefined && value <= schema.minimum || typeof schema.exclusiveMinimum === 'number' && value <= schema.exclusiveMinimum || schema.exclusiveMaximum === true && schema.maximum !== undefined && value >= schema.maximum || typeof schema.exclusiveMaximum === 'number' && value >= schema.exclusiveMaximum) return `${path} is outside the allowed range.`
      return null
    case 'boolean': return typeof value === 'boolean' ? null : `${path} must be true or false.`
    case 'string':
      if (typeof value !== 'string') return `${path} must be text.`
      if (strict && schema.minLength !== undefined && value.length < schema.minLength || schema.maxLength !== undefined && value.length > schema.maxLength) return `${path} has an invalid length.`
      return null
    default: return null
  }
}
