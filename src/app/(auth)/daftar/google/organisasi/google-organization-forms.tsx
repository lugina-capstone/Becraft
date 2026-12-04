"use client";

import { KeyRoundIcon, UserRoundIcon } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { BackLink } from "@/app/(auth)/_components/back-link";
import { uploadOrganizationLogo } from "@/app/(auth)/_components/logo-picker";
import {
  OrganizationFields,
  type OrganizationValues,
  SectionLabel,
} from "@/app/(auth)/_components/organization-fields";
import { TermsField } from "@/app/(auth)/_components/terms-field";
import {
  checkOrganizationCodeAction,
  type FormState,
  joinOrganizationWithGoogleAction,
  registerOrganizationWithGoogleAction,
  setOrganizationLogoAction,
  signOutAction,
  signOutToSignUpAction,
} from "@/app/(auth)/actions";
import { ConnectedAccount } from "@/app/(auth)/daftar/google/google-profile-form";
import { SubmittedScreen } from "@/app/(auth)/daftar/organisasi/baru/organization-form";
import {
  type CodeCheck,
  INVALID_CODE,
  OrganizationPreview,
} from "@/app/(auth)/daftar/organisasi/gabung/join-form";
import { AuthHeading, AuthPanel } from "@/components/layout/auth-panel";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField, fieldDescribedBy } from "@/components/ui/form-field";
import { InputWithIcon } from "@/components/ui/input";

type Account = { name: string; email: string };

const FOOTER =
  "Koneksi Google terenkripsi. Becraft hanya menerima nama, email, dan foto profil Google Anda.";

function NameField({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  return (
    <FormField id="name" label="Nama lengkap" required error={error}>
      <InputWithIcon
        id="name"
        icon={UserRoundIcon}
        autoComplete="name"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={fieldDescribedBy("name", { error })}
      />
    </FormField>
  );
}

/** Keluar dari akun Google ini; akun yang belum lengkap ikut dihapus bila beralih ke formulir email. */
function OtherAccountLinks() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
      <form action={signOutAction}>
        <button
          type="submit"
          className="text-small-strong text-primary-500 hover:underline"
        >
          Gunakan akun Google lain
        </button>
      </form>
      <span aria-hidden="true" className="text-small text-subtle">
        ·
      </span>
      <form action={signOutToSignUpAction}>
        <button
          type="submit"
          className="text-small-medium text-muted-foreground hover:underline"
        >
          Daftar lewat formulir email
        </button>
      </form>
    </div>
  );
}

/** Lengkapi data akun Google di jalur "Organisasi baru". */
function GoogleOrganizationForm({ name: initialName, email }: Account) {
  const [name, setName] = React.useState(initialName);
  const [organization, setOrganization] = React.useState<OrganizationValues>({
    organizationName: "",
  });
  const [terms, setTerms] = React.useState(false);
  const [logo, setLogo] = React.useState<File | null>(null);
  const [state, setState] = React.useState<FormState>({});
  const [submittedAt, setSubmittedAt] = React.useState<Date>();
  const [pending, startTransition] = React.useTransition();
  const errors = state.fieldErrors ?? {};

  if (submittedAt)
    return (
      <SubmittedScreen
        organizationName={organization.organizationName}
        organizationType={organization.organizationType}
        applicantName={name}
        email={email}
        submittedAt={submittedAt}
      />
    );

  return (
    <AuthPanel
      topStart={
        <BackLink href="/daftar/organisasi">Kembali ke pilihan jalur</BackLink>
      }
      footer={FOOTER}
    >
      <AuthHeading
        title="Daftarkan organisasi baru"
        description="Akun Google berhasil terhubung. Lengkapi data organisasi; pengajuan ditinjau Administrator sebelum akun Admin Organisasi aktif."
      />
      <ConnectedAccount name={name || initialName} email={email} />
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          startTransition(async () => {
            const result = await registerOrganizationWithGoogleAction({
              name,
              ...organization,
              terms,
            });
            setState(result);
            if (!result.ok) return;
            if (logo) {
              const uploaded = await uploadOrganizationLogo(
                logo,
                setOrganizationLogoAction,
              ).catch(() => false);
              if (!uploaded)
                toast.error(
                  "Logo gagal diunggah. Anda bisa mengunggahnya nanti di Profil organisasi.",
                );
            }
            setSubmittedAt(new Date());
          });
        }}
      >
        <SectionLabel>Data diri</SectionLabel>
        <NameField value={name} onChange={setName} error={errors.name} />
        <SectionLabel>Data organisasi</SectionLabel>
        <OrganizationFields
          values={organization}
          onChange={setOrganization}
          errors={errors}
          logo={logo}
          onLogoChange={setLogo}
        />
        <TermsField
          checked={terms}
          onCheckedChange={setTerms}
          error={errors.terms}
        />
        {state.error && <Alert tone="danger">{state.error}</Alert>}
        <Button type="submit" size="lg" disabled={pending}>
          Kirim pengajuan
        </Button>
      </form>
      <OtherAccountLinks />
    </AuthPanel>
  );
}

/** Lengkapi data akun Google di jalur "Gabung organisasi". */
function GoogleJoinForm({ name: initialName, email }: Account) {
  const [name, setName] = React.useState(initialName);
  const [code, setCode] = React.useState("");
  const [terms, setTerms] = React.useState(false);
  const [check, setCheck] = React.useState<CodeCheck>();
  const [state, setState] = React.useState<FormState>({});
  const [pending, startTransition] = React.useTransition();
  // Transisi terpisah agar pengecekan kode tidak menonaktifkan tombol kirim di tengah klik.
  const [, startCodeCheck] = React.useTransition();
  const errors: Record<string, string> = {
    ...state.fieldErrors,
    ...(check?.valid === false && { code: INVALID_CODE }),
  };

  const checkTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(checkTimer.current), []);

  function checkCode(value: string) {
    clearTimeout(checkTimer.current);
    if (value.trim().length < 4) return setCheck(undefined);
    startCodeCheck(async () =>
      setCheck(await checkOrganizationCodeAction(value)),
    );
  }

  return (
    <AuthPanel
      topStart={
        <BackLink href="/daftar/organisasi">Kembali ke pilihan jalur</BackLink>
      }
      footer={FOOTER}
    >
      <AuthHeading
        title="Gabung ke organisasi"
        description="Akun Google berhasil terhubung. Masukkan kode organisasi dari admin; akun langsung aktif sebagai anggota."
      />
      <ConnectedAccount name={name || initialName} email={email} />
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          startTransition(async () =>
            setState(
              (await joinOrganizationWithGoogleAction({ name, code, terms })) ??
                {},
            ),
          );
        }}
      >
        <NameField value={name} onChange={setName} error={errors.name} />
        <FormField
          id="code"
          label="Kode organisasi"
          required
          description="Minta kode ke admin organisasi Anda. Huruf besar/kecil tidak dibedakan."
          error={errors.code}
        >
          <InputWithIcon
            id="code"
            icon={KeyRoundIcon}
            autoComplete="off"
            placeholder="Contoh: SMKN4BDG"
            value={code}
            onChange={(event) => {
              const value = event.target.value.toUpperCase();
              setCode(value);
              setCheck(undefined);
              clearTimeout(checkTimer.current);
              checkTimer.current = setTimeout(() => checkCode(value), 500);
            }}
            onBlur={(event) => {
              if (!check) checkCode(event.target.value);
            }}
            aria-invalid={Boolean(errors.code)}
            aria-describedby={fieldDescribedBy("code", {
              error: errors.code,
              description: true,
            })}
          />
        </FormField>
        {check?.valid && (
          <OrganizationPreview name={check.name} type={check.type} />
        )}
        <TermsField
          checked={terms}
          onCheckedChange={setTerms}
          error={errors.terms}
        />
        {state.error && <Alert tone="danger">{state.error}</Alert>}
        <Button type="submit" size="lg" disabled={pending}>
          Gabung ke organisasi
        </Button>
      </form>
      <OtherAccountLinks />
    </AuthPanel>
  );
}

export { GoogleJoinForm, GoogleOrganizationForm };
