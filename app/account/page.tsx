import type { Metadata } from 'next'
import { BrandChrome } from '@/components/BrandChrome'
import { AccountHome } from '@/components/account/AccountHome'

export const metadata: Metadata = {
  title: 'Your account',
  robots: { index: false, follow: false },
}

export default function AccountPage() {
  return (
    <BrandChrome>
      <div className="min-h-[70vh] bg-[#FAF9F5]">
        <AccountHome />
      </div>
    </BrandChrome>
  )
}
