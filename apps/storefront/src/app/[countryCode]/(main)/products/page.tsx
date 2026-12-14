import { redirect } from "next/navigation"

export default async function ProductsIndexPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  redirect(`/${countryCode}/store`)
}
