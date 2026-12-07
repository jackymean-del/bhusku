import type { Metadata } from 'next'
import { BrandChrome } from '@/components/BrandChrome'
import { AccountHome } from '@/components/account/AccountHome'

export const metadata: Metadata = {
  title: 'Your account',
  robots: { index: false, follow: false },
}

export default function AccountPage() {
  return (
    <BrandChrome bg="bg-[#F7F6FB]">
      <AccountHome />
    </BrandChrome>
  )
}
