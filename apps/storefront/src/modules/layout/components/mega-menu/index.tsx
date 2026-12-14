import { listCategories } from "@/lib/data/categories"
import MegaMenu from "./mega-menu"

export async function MegaMenuWrapper() {
  const categories = await listCategories({
    fields: "id,name,handle,parent_category_id",
  }).catch(() => [])

  return <MegaMenu categories={categories} />
}

export default MegaMenuWrapper
