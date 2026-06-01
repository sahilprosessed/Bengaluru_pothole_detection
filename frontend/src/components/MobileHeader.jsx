import React from 'react'
import ThemeToggle from './ThemeToggle'
import BrandMark from './BrandMark'

export default function MobileHeader() {
  return (
    <header className="mobile-header lg:hidden">
      <BrandMark size="sm" showSubtitle={false} className="min-w-0 flex-1" />
      <ThemeToggle />
    </header>
  )
}
