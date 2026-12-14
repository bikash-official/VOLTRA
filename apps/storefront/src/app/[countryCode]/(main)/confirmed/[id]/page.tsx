import { redirect } from "next/navigation"

type Props = {
  params: Promise<{ countryCode: string; id: string }>
}

export default async function ConfirmedRedirectPage(props: Props) {
  const { countryCode, id } = await props.params
  redirect(`/${countryCode}/order/confirmed/${id}`)
}
