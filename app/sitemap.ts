import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ['', '/contact', '/terms', '/privacy', '/refunds', '/delivery']
  const lastModified = new Date()
  // Sign-in and sign-up are listed so a search can lead straight to them.
  return [...routes, '/sign-in', '/sign-up'].map(path => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency: path === '' ? 'monthly' : 'yearly',
    priority: path === '' ? 1 : 0.5,
  }))
}
