import React from 'react'
import BrandLogo from './BrandLogo'
import { BRAND } from '../config/city'

/**
 * Logo + title block for sidebar, mobile header, login.
 * layout: horizontal | stacked | compact
 */
export default function BrandMark({
  size = 'md',
  layout = 'horizontal',
  showSubtitle = true,
  className = '',
}) {
  return (
    <div className={`brand-mark brand-mark--${layout} ${className}`}>
      <BrandLogo size={size} />
      <div className="brand-mark-text">
        <span className="brand-title-main">{BRAND.shortName}</span>
        <span className="brand-title-sub">{BRAND.productLine}</span>
        {showSubtitle && layout !== 'compact' && (
          <span className="brand-tagline">{BRAND.tagline}</span>
        )}
      </div>
    </div>
  )
}
