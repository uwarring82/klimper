import { headers } from 'next/headers'

// Reference deployment only. The authenticating gateway must strip incoming
// identity headers, set verified values and be the only route to this origin.
export async function owner(){
  const h=await headers()
  if(!h.get('oai-authenticated-user-email'))return null
  return h.get('oai-authenticated-user-id') || null
}
