import { drizzle } from 'drizzle-orm/d1'
import { env } from 'cloudflare:workers'
import { stories } from './schema'

export function getDb(){
  const binding=env.DB
  if(!binding)throw new Error('D1-Bindung DB fehlt')
  return drizzle(binding,{schema:{stories}})
}
