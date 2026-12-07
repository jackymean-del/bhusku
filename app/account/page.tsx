import type { Metadata } from 'next'
import { BrandChrome } from '@/components/BrandChrome'
import { AccountHome } from '@/components/account/AccountHome'

export const metadata: Metadata = {
  title: 'Your account',
  robots: { index: false, follow: false },
}

export default function AccountPage() {
  return (
    <BrandChrome footer={false}>
      <div className="min-h-[calc(100vh-58px)] bg-[#F7F6FB]">
        <AccountHome />
      </div>
    </BrandChrome>
  )
}
