import React from 'react'
import type { Metadata } from 'next'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { InteriorProjectProvider } from '@/components/interior-studio/interior-project-provider'
import { ProjectProgressIndicator } from '@/components/interior-studio/studio-ui'
import { HeaderOffset } from '@/components/interior-studio/header-offset'

export const metadata: Metadata = {
  title: 'Smart Interior Studio | Green & Young Interiors',
  description:
    'Plan your rooms, compare materials and finishes, and receive an indicative interior estimate with Green & Young Smart Interior Studio.',
}

export default function InteriorStudioLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#1C1917]">
      <Header />
      <InteriorProjectProvider>
        <HeaderOffset>
          <ProjectProgressIndicator />
          <main className="flex-grow">{children}</main>
        </HeaderOffset>
      </InteriorProjectProvider>
      <Footer />
    </div>
  )
}
