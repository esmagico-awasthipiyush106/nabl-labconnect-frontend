import type { Resolver, ResolverResult } from 'react-hook-form';
import {
  createLabTestBodySchema,
  updateLabTestBodySchema,
  setLabBankAccountBodySchema,
  setLabHolidaysBodySchema,
  updateLabProfileBodySchema,
  type LabProfile,
  type LabTest,
  type SetLabHolidaysBody,
} from '@/contract';
import { checkBody, contractResolver, numberOrUndefined, paiseToRupees, rupeesToPaise, textOrNull } from '@/lib/forms';

/* ---------- lab details ---------- */

export interface LabDetailsFormValues {
  address: string;
  city: string;
  pincode: string;
  /** Text of the coordinate inputs; empty clears the coordinate. */
  lat: string;
  lng: string;
  receivingHours: string;
  /** The lab's own prefix for generated sample ids (§4.6); empty uses the lab name's capitals. */
  sampleRefPrefix: string;
}

export const LAB_DETAILS_FIELDS = ['address', 'city', 'pincode', 'lat', 'lng', 'receivingHours', 'sampleRefPrefix'] as const;

export function labDetailsDefaults(profile: LabProfile): LabDetailsFormValues {
  return {
    address: profile.address,
    city: profile.city,
    pincode: profile.pincode,
    lat: profile.lat === null ? '' : String(profile.lat),
    lng: profile.lng === null ? '' : String(profile.lng),
    receivingHours: profile.receivingHours,
    sampleRefPrefix: profile.sampleRefPrefix ?? '',
  };
}

export function toLabDetailsBody(values: LabDetailsFormValues) {
  return {
    address: values.address,
    city: values.city,
    pincode: values.pincode.trim(),
    lat: numberOrUndefined(values.lat) ?? null,
    lng: numberOrUndefined(values.lng) ?? null,
    receivingHours: values.receivingHours,
    sampleRefPrefix: values.sampleRefPrefix.trim() || null,
  };
}

export const labDetailsResolver = contractResolver(updateLabProfileBodySchema, toLabDetailsBody);

/* ---------- tests ---------- */

/** What the inputs of the add/edit test dialog hold. Names match the request body. */
export interface LabTestFormValues {
  /** The chosen NABL 120 product's id as text; empty until one is picked. */
  nablProductId: string;
  /** The lab's own name for the test. */
  parameter: string;
  method: string;
  range: string;
  /** Rupees per sample as typed. Empty means "price on request". */
  pricePaise: string;
  tatDays: string;
  minQty: string;
  sampleConditions: string;
  isActive: boolean;
  /** `'true'` or `'false'`; empty until the lab chooses. */
  isAccredited: '' | 'true' | 'false';
  accreditationDeclared: boolean;
}

export const LAB_TEST_FIELDS = [
  'nablProductId',
  'parameter',
  'method',
  'range',
  'pricePaise',
  'tatDays',
  'minQty',
  'sampleConditions',
  'isActive',
  'isAccredited',
  'accreditationDeclared',
] as const;

export function labTestDefaults(test?: LabTest): LabTestFormValues {
  return {
    nablProductId: test?.nablProduct ? String(test.nablProduct.id) : '',
    parameter: test?.parameter ?? '',
    method: test?.method ?? '',
    range: test?.range ?? '',
    pricePaise: paiseToRupees(test?.pricePaise),
    tatDays: test ? String(test.tatDays) : '',
    minQty: test?.minQty ?? '',
    sampleConditions: test?.sampleConditions ?? '',
    isActive: test?.isActive ?? true,
    isAccredited: test ? (test.isAccredited ? 'true' : 'false') : '',
    // A new test, or a change of status, needs the lab to tick the declaration again.
    accreditationDeclared: false,
  };
}

const accredited = (value: LabTestFormValues['isAccredited']) => (value === '' ? undefined : value === 'true');

/** The body of `POST /lab/tests`. An empty price becomes `null`: the test is offered as "price on request". */
export function toLabTestBody(values: LabTestFormValues) {
  return {
    nablProductId: numberOrUndefined(values.nablProductId),
    parameter: values.parameter,
    method: values.method,
    range: textOrNull(values.range),
    pricePaise: rupeesToPaise(values.pricePaise),
    tatDays: numberOrUndefined(values.tatDays),
    minQty: textOrNull(values.minQty),
    sampleConditions: textOrNull(values.sampleConditions),
    isActive: values.isActive,
    isAccredited: accredited(values.isAccredited),
    accreditationDeclared: values.accreditationDeclared || undefined,
  };
}

/**
 * The body of `PATCH /lab/tests/:id` for `test`: every field, except that the product is left out
 * while none is picked (an older, unclassified test), and the accreditation status (with the
 * declaration) only when it changes.
 */
export function toLabTestUpdateBody(test: LabTest, values: LabTestFormValues) {
  const { nablProductId, isAccredited, accreditationDeclared, ...rest } = toLabTestBody(values);
  return {
    ...rest,
    ...(nablProductId === undefined ? {} : { nablProductId }),
    ...(isAccredited === undefined || isAccredited === test.isAccredited ? {} : { isAccredited, accreditationDeclared }),
  };
}

export const labTestResolver = contractResolver(createLabTestBodySchema, toLabTestBody);

export const labTestUpdateResolver = (test: LabTest) =>
  contractResolver(updateLabTestBodySchema, (values: LabTestFormValues) => toLabTestUpdateBody(test, values));

/* ---------- bank account ---------- */

export interface BankAccountFormValues {
  holderName: string;
  accountNo: string;
  ifsc: string;
}

export const BANK_ACCOUNT_FIELDS = ['holderName', 'accountNo', 'ifsc'] as const;

export const bankAccountResolver = contractResolver(setLabBankAccountBodySchema, (values: BankAccountFormValues) => ({
  holderName: values.holderName,
  accountNo: values.accountNo.replace(/\s/g, ''),
  ifsc: values.ifsc,
}));

/* ---------- holidays ---------- */

export interface HolidayFormValues {
  date: string;
}

/**
 * Validates "the saved dates plus this one" with the contract schema; any problem (not a date, already
 * in the list, too many) is shown under the one date input. On success the body is the whole new list, sorted.
 */
export function holidayResolver(existing: readonly string[]): Resolver<HolidayFormValues, unknown, SetLabHolidaysBody> {
  const fail = (message: string): ResolverResult<HolidayFormValues, SetLabHolidaysBody> => ({
    values: {},
    errors: { date: { type: 'validate', message } },
  });
  return (values) => {
    if (existing.includes(values.date)) return fail('That date is already in the list');
    const result = checkBody(setLabHolidaysBodySchema, { dates: [...existing, values.date].sort() });
    return result.ok ? { values: result.body, errors: {} } : fail(result.issues[0]?.message ?? 'Enter a date');
  };
}
