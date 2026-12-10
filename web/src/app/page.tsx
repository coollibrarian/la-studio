import { getLatestRelease } from '@/lib/releases'
import { LandingPage } from '@/components/landing-page'

export const revalidate = 300

export default async function HomePage() {
  const release = await getLatestRelease()
  return <LandingPage release={release} />
}
