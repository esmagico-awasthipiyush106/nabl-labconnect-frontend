'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { BookabilityIssue, LabProfile } from '@/contract';
import { CertChip } from '@/components/lab';
import {
  Banner,
  Button,
  Checkbox,
  Field,
  FieldGrid,
  FormError,
  Input,
  KeyValue,
  Modal,
  Panel,
  PanelBody,
  PanelHeader,
  Textarea,
  useToast,
} from '@/components/ui';
import { applyApiError, errorMessage } from '@/lib/forms';
import { formatDate } from '@/lib/format';
import { LAB_DETAILS_FIELDS, labDetailsDefaults, labDetailsResolver } from './forms';
import { useUpdateLabProfile } from './hooks';

/** What the lab can do about each reason it is not bookable. */
export const BOOKABILITY_ISSUE_TEXT: Record<BookabilityIssue, string> = {
  no_priced_test: 'No active test has a price. Add a test with a price under “Tests and prices”.',
  certificate_expired: 'Your NABL certificate has expired. Send the renewed certificate to Lab Connect.',
  accreditation_not_active: 'Your NABL accreditation is not active. Contact Lab Connect.',
  not_accepting_bookings: '“Accept new bookings” is switched off.',
};

/** Lists why buyers cannot book the lab. Renders nothing when the lab is bookable. */
export function BookabilityBanner({ profile }: { profile: LabProfile }) {
  if (profile.bookable && profile.bookabilityIssues.length === 0) return null;
  return (
    <Banner tone="warn" title="Buyers can’t book your lab yet.">
      {profile.bookabilityIssues.length ? (
        <ul className="mt-1 list-disc pl-5">
          {profile.bookabilityIssues.map((issue) => (
            <li key={issue}>{BOOKABILITY_ISSUE_TEXT[issue] ?? issue}</li>
          ))}
        </ul>
      ) : null}
    </Banner>
  );
}

function EditDetailsModal({ profile, onClose }: { profile: LabProfile; onClose: () => void }) {
  const { toast } = useToast();
  const update = useUpdateLabProfile();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: labDetailsResolver, defaultValues: labDetailsDefaults(profile) });

  const submit = handleSubmit((body) => {
    setFormError(null);
    update.mutate(body, {
      onSuccess: () => {
        toast('Lab details saved');
        onClose();
      },
      onError: (error) => setFormError(applyApiError(error, setError, LAB_DETAILS_FIELDS)),
    });
  });

  return (
    <Modal
      open
      onClose={onClose}
      onSubmit={submit}
      title="Edit lab details"
      footer={
        <>
          <Button onClick={onClose} disabled={update.isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={update.isPending}>
            {update.isPending ? 'Saving…' : 'Save'}
          </Button>
        </>
      }
    >
      <FieldGrid>
        <Field label="Address" className="col-span-full" error={errors.address?.message}>
          <Textarea rows={2} {...register('address')} />
        </Field>
        <Field label="City" error={errors.city?.message}>
          <Input {...register('city')} />
        </Field>
        <Field label="PIN code" error={errors.pincode?.message}>
          <Input inputMode="numeric" maxLength={6} {...register('pincode')} />
        </Field>
        <Field label="Latitude" optional error={errors.lat?.message}>
          <Input inputMode="decimal" placeholder="23.07" {...register('lat')} />
        </Field>
        <Field label="Longitude" optional error={errors.lng?.message}>
          <Input inputMode="decimal" placeholder="72.66" {...register('lng')} />
        </Field>
        <Field
          label="Receiving hours"
          className="col-span-full"
          hint="Shown to buyers and printed on sample slips."
          error={errors.receivingHours?.message}
        >
          <Input placeholder="Mon to Sat, 9:30 am to 6 pm" {...register('receivingHours')} />
        </Field>
        <Field
          label="Sample ID prefix"
          optional
          className="col-span-full"
          hint="Your own code at the front of generated sample ids, e.g. SIGMA → SIGMA/26/24811-1. Leave blank to use your lab name’s capitals. You can still type a different id for any sample at intake."
          error={errors.sampleRefPrefix?.message}
        >
          <Input placeholder="SIGMA" maxLength={16} {...register('sampleRefPrefix')} />
        </Field>
      </FieldGrid>
      <p className="mt-3 text-[13px] text-muted">
        Coordinates let buyers see how far the lab is from their site. The lab name and accreditation are changed by
        Lab Connect only.
      </p>
      <FormError>{formError}</FormError>
    </Modal>
  );
}

/** Name, accreditation chip, address and hours, and the accept-bookings switch. */
export function DetailsPanel({ profile }: { profile: LabProfile }) {
  const { toast } = useToast();
  const update = useUpdateLabProfile();
  const [editing, setEditing] = useState(false);

  const toggleAccepting = (acceptingBookings: boolean) =>
    update.mutate(
      { acceptingBookings },
      {
        onSuccess: () => toast(acceptingBookings ? 'Taking new bookings again' : 'New bookings paused'),
        onError: (error) => toast(errorMessage(error), { tone: 'bad' }),
      },
    );

  return (
    <Panel>
      <PanelHeader>
        <h2 className="flex-1">{profile.name}</h2>
        <CertChip lab={profile} />
        <Button size="sm" onClick={() => setEditing(true)}>
          Edit details
        </Button>
      </PanelHeader>
      <PanelBody>
        <KeyValue
          className="my-0"
          items={[
            { label: 'Address', value: `${profile.address}, ${profile.city} ${profile.pincode}` },
            {
              label: 'Coordinates',
              value: profile.lat !== null && profile.lng !== null ? `${profile.lat}, ${profile.lng}` : 'Not set',
            },
            { label: 'Receiving hours', value: profile.receivingHours || 'Not published' },
            { label: 'Sample ID prefix', value: profile.sampleRefPrefix ?? 'From lab name' },
            {
              label: 'Accreditation',
              value: `${profile.nablCertNo}, valid till ${formatDate(profile.validTo)}`,
            },
            {
              label: 'Rating',
              value: profile.ratingCount
                ? `${profile.ratingAvg?.toFixed(1)} from ${profile.ratingCount} ${profile.ratingCount === 1 ? 'rating' : 'ratings'}`
                : 'No ratings yet',
            },
          ]}
        />
        <Checkbox
          className="mt-4"
          checked={profile.acceptingBookings}
          disabled={update.isPending}
          onChange={(event) => toggleAccepting(event.target.checked)}
        >
          <b className="font-medium">Accept new bookings</b>
          <br />
          <span className="text-[13px] text-muted">
            Turn off during audits or equipment downtime. Existing bookings are not affected.
          </span>
        </Checkbox>
      </PanelBody>
      {editing ? <EditDetailsModal profile={profile} onClose={() => setEditing(false)} /> : null}
    </Panel>
  );
}
