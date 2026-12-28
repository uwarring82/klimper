import { getChatGPTUser } from './chatgpt-auth'

export async function owner() {
  const identity = await getChatGPTUser()
  if (identity) return identity.userId
  return null
}
