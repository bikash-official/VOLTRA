import { Button, Drawer, Input, Label, Select, Text } from "@medusajs/ui";
import { AdminUpdateCompany } from "../../../../types";
import { ChangeEvent, useState } from "react";
import { useRegions } from "../../../hooks/api";
import { sdk } from "../../../lib/client";

export function CompanyForm({
  company,
  handleSubmit,
  loading,
  error,
}: {
  company?: AdminUpdateCompany;
  handleSubmit: (data: AdminUpdateCompany) => Promise<void>;
  loading: boolean;
  error: Error | null;
}) {
  const [formData, setFormData] = useState<AdminUpdateCompany>(
    company || ({} as AdminUpdateCompany)
  );
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);

  const { regions, isPending: regionsLoading } = useRegions();

  const currencyCodes = regions?.map((region) => region.currency_code);
  const countries = regions?.flatMap((region) => region.countries);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.name === "logo_url") {
      setPreviewFailed(false);
    }
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setLogoUploadError(null);
    setPreviewFailed(false);
    try {
      const { files } = await sdk.admin.upload.create({ files: [file] });
      const uploadedUrl = files?.[0]?.url;
      if (!uploadedUrl) {
        throw new Error("Upload completed without returning a file URL.");
      }
      setFormData((prev) => ({ ...prev, logo_url: uploadedUrl }));
    } catch (err) {
      setLogoUploadError(
        err instanceof Error
          ? err.message
          : "Failed to upload company logo image."
      );
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleCurrencyChange = (value: string) => {
    setFormData({ ...formData, currency_code: value });
  };

  const handleCountryChange = (value: string) => {
    setFormData({ ...formData, country: value });
  };

  return (
    <form>
      <Drawer.Body className="p-4">
        <div className="flex flex-col gap-2">
          <Label size="xsmall">Company Name</Label>
          <Input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="CoreWave Enterprise Pty Ltd"
          />
          <Label size="xsmall">Company Phone</Label>
          <Input
            type="text"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            placeholder="+61 2 8000 1234"
          />
          <Label size="xsmall">Company Email</Label>
          <Input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="procurement@corewave.local"
          />
          <Label size="xsmall">Company Address</Label>
          <Input
            type="text"
            name="address"
            value={formData.address || ""}
            onChange={handleChange}
            placeholder="Level 8, 100 George St"
          />
          <Label size="xsmall">Company City</Label>
          <Input
            type="text"
            name="city"
            value={formData.city || ""}
            onChange={handleChange}
            placeholder="Sydney"
          />
          <Label size="xsmall">Company State</Label>
          <Input
            type="text"
            name="state"
            value={formData.state || ""}
            onChange={handleChange}
            placeholder="NSW"
          />
          <Label size="xsmall">Company Postcode</Label>
          <Input
            type="text"
            name="zip"
            value={formData.zip || ""}
            onChange={handleChange}
            placeholder="2000"
          />
          <div className="flex gap-4 w-full">
            <div className="flex flex-col gap-2 w-1/2">
              <Label size="xsmall">Company Country</Label>
              <Select
                name="country"
                value={formData.country || ""}
                onValueChange={handleCountryChange}
                disabled={regionsLoading}
              >
                <Select.Trigger disabled={regionsLoading}>
                  <Select.Value placeholder="Select a country" />
                </Select.Trigger>
                <Select.Content className="z-50">
                  {countries?.map((country) => (
                    <Select.Item
                      key={country?.iso_2 || ""}
                      value={country?.iso_2 || ""}
                    >
                      {country?.name}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select>
            </div>
            <div className="flex flex-col gap-2 w-1/2">
              <Label size="xsmall">Currency</Label>

              <Select
                name="currency_code"
                value={formData.currency_code || ""}
                onValueChange={handleCurrencyChange}
                defaultValue={currencyCodes?.[0]}
                disabled={regionsLoading}
              >
                <Select.Trigger disabled={regionsLoading}>
                  <Select.Value placeholder="Select a currency" />
                </Select.Trigger>

                <Select.Content className="z-50">
                  {currencyCodes?.map((currencyCode) => (
                    <Select.Item key={currencyCode} value={currencyCode}>
                      {currencyCode.toUpperCase()}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select>
            </div>
          </div>
          <div className="flex flex-col gap-2 pt-2 border-t border-ui-border-base">
            <div className="flex items-center justify-between gap-2">
              <Label size="xsmall">Company Logo</Label>
              <Text size="xsmall" className="text-ui-fg-muted">
                Local dev file storage (S3 enabled in AWS phase)
              </Text>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md border border-ui-border-base bg-ui-bg-subtle flex items-center justify-center">
                {formData.logo_url && !previewFailed ? (
                  <img
                    src={formData.logo_url}
                    alt={`${formData.name || "Company"} logo preview`}
                    className="h-full w-full object-contain p-1"
                    onError={() => setPreviewFailed(true)}
                  />
                ) : (
                  <span className="font-mono text-xs font-bold text-ui-fg-subtle">
                    {(formData.name || "CW").slice(0, 2).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="flex-1 flex flex-col gap-1.5">
                <Input
                  type="file"
                  accept="image/*"
                  disabled={uploadingLogo || loading}
                  onChange={handleLogoUpload}
                />
                {uploadingLogo && (
                  <Text size="xsmall" className="text-ui-fg-subtle">
                    Uploading logo to local dev storage...
                  </Text>
                )}
                {logoUploadError && (
                  <Text size="xsmall" className="text-ui-fg-error">
                    {logoUploadError}
                  </Text>
                )}
              </div>
            </div>
            <Label size="xsmall">Company Logo URL</Label>
            <Input
              type="text"
              name="logo_url"
              value={formData.logo_url || ""}
              onChange={handleChange}
              placeholder="https://corewave.local/company-logo.png"
            />
          </div>
        </div>
      </Drawer.Body>
      <Drawer.Footer>
        <Drawer.Close asChild>
          <Button variant="secondary">Cancel</Button>
        </Drawer.Close>
        <Button
          isLoading={loading}
          onClick={async () => await handleSubmit(formData)}
        >
          Save
        </Button>
        {error && (
          <Text className="txt-compact-small text-ui-fg-warning">
            Error: {error?.message}
          </Text>
        )}
      </Drawer.Footer>
    </form>
  );
}
