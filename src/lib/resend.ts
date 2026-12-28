import { Resend } from 'resend'

let client: Resend | undefined

function getClient() {
  if (!client) client = new Resend(process.env.RESEND_API_KEY)
  return client
}

export const resend = {
  emails: {
    send: (...args: Parameters<Resend['emails']['send']>) => getClient().emails.send(...args),
  },
}
