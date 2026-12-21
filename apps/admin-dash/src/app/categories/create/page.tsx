/**
 * @file page.tsx
 * @description Dedicated Category Creation Page (< 150 lines).
 * Features split layout with form fields and real-time storefront preview card.
 */

"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/common"
import { CreateCategoryForm } from "@/components/categories/create-category-form"
import { CategoryFormPreview } from "@/components/categories/category-form-preview"
import { useCategoriesQuery } from "@/hooks/use-category-query"
import type { CategoryStatus } from "@/types/category"

export default function CreateCategoryPage() {
  const { data: rawCategories } = useCategoriesQuery()
  const existingCategories = rawCategories?.items ?? (Array.isArray(rawCategories) ? rawCategories : [])

  const [previewData, setPreviewData] = React.useState<{
    name: string
    slug: string
    parentId: string
    status: CategoryStatus
    sortOrder: number
    imageUrl: string
    description: string
  }>({
    name: "",
    slug: "",
    parentId: "",
    status: "ACTIVE",
    sortOrder: 0,
    imageUrl: "",
    description: "",
  })

  return (
    <div className="flex-1 space-y-6 p-4 lg:p-8 max-w-[1400px] mx-auto">
      {/* 1. Header & Back Navigation */}
      <div className="flex items-center justify-between">
        <Link href="/categories">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground -ml-2"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Categories</span>
          </Button>
        </Link>
      </div>

      <PageHeader
        title="Create New Category"
        badge="Catalog Taxonomy"
        badgeVariant="brand"
        description="Add a taxonomy node, configure hierarchical parent links, SEO URL slugs, and faceted navigation filters."
      />

      {/* 2. Split Layout: Form (Left) & Real-time Live Preview (Right) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Input Form */}
        <div className="lg:col-span-7">
          <CreateCategoryForm
            existingCategories={existingCategories}
            onFormChange={setPreviewData}
          />
        </div>

        {/* Right: Live Preview */}
        <div className="lg:col-span-5 sticky top-6">
          <CategoryFormPreview
            name={previewData.name}
            slug={previewData.slug}
            parentId={previewData.parentId}
            status={previewData.status}
            sortOrder={previewData.sortOrder}
            imageUrl={previewData.imageUrl}
            description={previewData.description}
            existingCategories={existingCategories}
          />
        </div>
      </div>
    </div>
  )
}
