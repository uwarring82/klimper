import { validInk, maxInkLength } from '../../../../app/impression'
import { sameCover } from '../../../../app/shelf'
import { desc, eq, and } from 'drizzle-orm'
import { z } from 'zod'
import { getDb } from '../../../db'
import { stories } from '../../../db/schema'
import { owner } from '../../owner'

export const dynamic = 'force-dynamic'
const headers = {'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff'}
function reply(body: unknown, status=200) { return Response.json(body,{status,headers}) }
const write = z.object({
  id: z.string().uuid(),
  body: z.string().max(250000),
  ink: z.string().max(maxInkLength).nullable().optional(),
  title: z.string().max(120),
  rev: z.number().int().min(0).max(2147483646),
  archived: z.boolean(),
  cover: z.object({
    author:z.string().max(48),
    tone:z.number().int().min(0).max(7),
    motif:z.number().int().min(0).max(5),
    typeface:z.number().int().min(0).max(2),
    frame:z.number().int().min(0).max(2)
  }).nullable().optional()
}).refine(({ink,body})=>validInk(ink,body.length,body),{path:['ink']})
const projection = { id:stories.id, rev:stories.rev, updated:stories.updated, body:stories.body, ink:stories.ink, title:stories.title, archived:stories.archived, cover:stories.cover }
export async function GET(){
  const user = await owner()
  if(!user) return reply({},401)
  const docs = await getDb().select(projection).from(stories).where(eq(stories.owner,user)).orderBy(desc(stories.updated))
  return reply(docs)
}
export async function POST(request:Request) {
  const user = await owner()
  if(!user) return reply({},401)
  if(request.headers.get('sec-fetch-site')==='cross-site' || request.headers.get('content-type')?.split(';')[0]!=='application/json') return reply({},403)
  const parsed = write.safeParse(await request.json().catch(()=>null))
  if(!parsed.success) return reply({},400)
  const {id,rev,body,ink=null,title,archived,cover} = parsed.data
  const values = {body,ink,title,archived,cover,rev:rev+1,updated:Date.now()}
  const db = getDb()
  const match=and(eq(stories.id,id),eq(stories.owner,user))
  // Check and write in the same SQL statement, so races can't overwrite another device.
  const [saved] = rev===0
    ? await db.insert(stories).values({...values,owner:user,id}).onConflictDoNothing().returning(projection)
    : await db.update(stories).set(values).where(and(match,eq(stories.rev,rev))).returning(projection)
  if(saved) return reply(saved)
  const [current]=await db.select(projection).from(stories).where(match)
  if(current && current.body===body && (current.ink??null)===ink &&
    current.title===title && current.archived===archived && (cover===undefined || sameCover(current.cover,cover))) return reply(current)
  return reply(current??null,409)
}
