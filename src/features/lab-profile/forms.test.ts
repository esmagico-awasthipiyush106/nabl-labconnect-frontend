import { describe, expect, it } from 'vitest';
import { createLabTestBodySchema, updateLabTestBodySchema, type LabTest } from '@/contract';
import { messageAt as message, resolve } from '@/lib/form-testing';
import {
  bankAccountResolver,
  holidayResolver,
  labDetailsResolver,
  labTestDefaults,
  labTestResolver,
  labTestUpdateResolver,
  toLabTestBody,
  toLabTestUpdateBody,
  type LabTestFormValues,
} from './forms';

const typed: LabTestFormValues = {
  nablProductId: '1403',
  parameter: ' Tensile strength ',
  method: 'IS 1608 (Part 1)',
  range: '',
  pricePaise: '850',
  tatDays: '5',
  minQty: '3 pieces × 600 mm',
  sampleConditions: '',
  isActive: true,
  isAccredited: 'true',
  accreditationDeclared: true,
};

const nablProduct = {
  id: 1403,
  name: 'Reinforcement - Steel',
  note: null,
  groupCode: '1.8.2',
  groupName: 'Building, Infrastructure & Construction Materials',
  disciplineCode: '1.8',
  disciplineName: 'Mechanical',
};

describe('lab test form', () => {
  it('turns what was typed into the contract body: rupees to paise, empty optional text to null', async () => {
    const { values, errors } = await resolve(labTestResolver, typed);
    expect(errors).toEqual({});
    expect(values).toEqual({
      nablProductId: 1403,
      parameter: 'Tensile strength',
      method: 'IS 1608 (Part 1)',
      range: null,
      pricePaise: 85000,
      tatDays: 5,
      minQty: '3 pieces × 600 mm',
      sampleConditions: null,
      isActive: true,
      isAccredited: true,
      accreditationDeclared: true,
      // The modal injects the test's request form; the create schema defaults it to null.
      requestForm: null,
    });
  });

  it('needs a NABL product, an accreditation status and the declaration for a new test', async () => {
    const { errors } = await resolve(labTestResolver, { ...typed, nablProductId: '', isAccredited: '' as const, accreditationDeclared: false });
    expect(Object.keys(errors).sort()).toEqual(['accreditationDeclared', 'isAccredited', 'nablProductId']);
    expect(message(errors, 'accreditationDeclared')).toBe('Confirm that the accreditation status is correct');
  });

  it('treats an empty price as "price on request"', async () => {
    const { values, errors } = await resolve(labTestResolver, { ...typed, pricePaise: '  ' });
    expect(errors).toEqual({});
    expect((values as { pricePaise: number | null }).pricePaise).toBeNull();
  });

  it('accepts paise and Indian digit grouping in the price', async () => {
    expect(toLabTestBody({ ...typed, pricePaise: '1,250.5' }).pricePaise).toBe(125050);
    expect(toLabTestBody({ ...typed, pricePaise: '₹ 2,187.72' }).pricePaise).toBe(218772);
    expect(toLabTestBody({ ...typed, pricePaise: '0' }).pricePaise).toBe(0);
  });

  it('refuses a price that is not an amount, is negative, or has fractions of a paisa', async () => {
    for (const pricePaise of ['abc', '-5', '10.999', '1e3']) {
      const { errors } = await resolve(labTestResolver, { ...typed, pricePaise });
      expect(message(errors, 'pricePaise'), pricePaise).toBe('Enter a number');
    }
  });

  it('puts a message on every empty required field', async () => {
    const { errors } = await resolve(labTestResolver, labTestDefaults());
    for (const path of ['nablProductId', 'parameter', 'method', 'tatDays', 'isAccredited']) {
      expect(message(errors, path), path).toBe('Required');
    }
    expect(Object.keys(errors).sort()).toEqual(['accreditationDeclared', 'isAccredited', 'method', 'nablProductId', 'parameter', 'tatDays']);
  });

  it('checks the turnaround against the contract limits', async () => {
    expect(message((await resolve(labTestResolver, { ...typed, tatDays: '0' })).errors, 'tatDays')).toBe('Must be 1 or more');
    expect(message((await resolve(labTestResolver, { ...typed, tatDays: '366' })).errors, 'tatDays')).toBe('Must be 365 or less');
    expect(message((await resolve(labTestResolver, { ...typed, tatDays: '2.5' })).errors, 'tatDays')).toBeDefined();
    expect(message((await resolve(labTestResolver, { ...typed, tatDays: 'soon' })).errors, 'tatDays')).toBe('Enter a number');
  });

  it('fills the edit dialog from a saved test and round-trips it', async () => {
    const saved: LabTest = {
      id: '0b8f5a0e-6f0f-4d5e-9d53-0d6f1f7f3a11',
      discipline: 'Mechanical',
      product: 'Reinforcement - Steel',
      parameter: 'Carbon content',
      method: 'IS 228',
      range: '0.01 to 2%',
      pricePaise: 120050,
      tatDays: 3,
      minQty: null,
      sampleConditions: 'Clean drillings',
      isActive: false,
      isAccredited: true,
      nablProduct,
      requestForm: null,
    };
    const defaults = labTestDefaults(saved);
    expect(defaults).toMatchObject({ nablProductId: '1403', pricePaise: '1200.50', tatDays: '3', minQty: '', isActive: false, isAccredited: 'true', accreditationDeclared: false });

    // Unchanged accreditation: not sent, so no declaration is needed.
    const body = toLabTestUpdateBody(saved, defaults);
    expect(body).toEqual({
      nablProductId: 1403,
      parameter: 'Carbon content',
      method: 'IS 228',
      range: '0.01 to 2%',
      pricePaise: 120050,
      tatDays: 3,
      minQty: null,
      sampleConditions: 'Clean drillings',
      isActive: false,
    });
    expect(updateLabTestBodySchema.safeParse(body).success).toBe(true);
    expect((await resolve(labTestUpdateResolver(saved), defaults)).errors).toEqual({});

    // A changed status is sent with the declaration, which must be ticked.
    expect(message((await resolve(labTestUpdateResolver(saved), { ...defaults, isAccredited: 'false' as const })).errors, 'accreditationDeclared')).toBeDefined();
    const declared = toLabTestUpdateBody(saved, { ...defaults, isAccredited: 'false', accreditationDeclared: true });
    expect(declared).toMatchObject({ isAccredited: false, accreditationDeclared: true });

    // An unclassified test can be saved without picking a product yet.
    const older = { ...saved, nablProduct: null, product: 'Steel bars' };
    expect(toLabTestUpdateBody(older, labTestDefaults(older))).not.toHaveProperty('nablProductId');

    expect(createLabTestBodySchema.safeParse(toLabTestBody({ ...defaults, accreditationDeclared: true })).success).toBe(true);
    expect(labTestDefaults({ ...saved, pricePaise: null }).pricePaise).toBe('');
  });
});

describe('lab details form', () => {
  const details = { address: 'Plot 214, Naroda GIDC', city: 'Ahmedabad', pincode: '382330', lat: '', lng: '', receivingHours: 'Mon to Sat', sampleRefPrefix: '' };

  it('sends empty coordinates as null, typed ones as numbers', async () => {
    expect((await resolve(labDetailsResolver, details)).values).toMatchObject({ lat: null, lng: null });
    expect((await resolve(labDetailsResolver, { ...details, lat: '23.07', lng: '72.66' })).values).toMatchObject({ lat: 23.07, lng: 72.66 });
  });

  it('keeps the sample id prefix, clears it when blank, and validates it (§4.6)', async () => {
    expect((await resolve(labDetailsResolver, details)).values).toMatchObject({ sampleRefPrefix: null });
    expect((await resolve(labDetailsResolver, { ...details, sampleRefPrefix: 'SIGMA' })).values).toMatchObject({ sampleRefPrefix: 'SIGMA' });
    expect(message((await resolve(labDetailsResolver, { ...details, sampleRefPrefix: 'bad prefix!' })).errors, 'sampleRefPrefix')).toBeTruthy();
  });

  it('shows field messages', async () => {
    const { errors } = await resolve(labDetailsResolver, { ...details, pincode: '12', lat: '95', receivingHours: '' });
    expect(message(errors, 'pincode')).toBe('Expected a 6-digit PIN code');
    expect(message(errors, 'lat')).toBe('Must be 90 or less');
    expect(message(errors, 'receivingHours')).toBe('Required');
  });
});

describe('bank account form', () => {
  it('upper-cases the IFSC and removes spaces from the account number', async () => {
    const { values, errors } = await resolve(bankAccountResolver, { holderName: 'Sigma Testing Laboratories', accountNo: '1234 5678 9012', ifsc: 'hdfc0001234' });
    expect(errors).toEqual({});
    expect(values).toEqual({ holderName: 'Sigma Testing Laboratories', accountNo: '123456789012', ifsc: 'HDFC0001234' });
  });

  it('shows the contract messages', async () => {
    const { errors } = await resolve(bankAccountResolver, { holderName: '', accountNo: '12AB', ifsc: 'HDFC1234' });
    expect(message(errors, 'holderName')).toBe('Required');
    expect(message(errors, 'accountNo')).toBe('Expected 9 to 18 digits');
    expect(message(errors, 'ifsc')).toBe('Expected an 11-character IFSC');
  });
});

describe('holiday form', () => {
  it('adds the date to the saved list, sorted', async () => {
    const { values, errors } = await resolve(holidayResolver(['2026-12-25', '2027-01-26']), { date: '2027-01-01' });
    expect(errors).toEqual({});
    expect(values).toEqual({ dates: ['2026-12-25', '2027-01-01', '2027-01-26'] });
  });

  it('refuses an empty date and a date already listed', async () => {
    expect(message((await resolve(holidayResolver([]), { date: '' })).errors, 'date')).toBe('Required');
    expect(message((await resolve(holidayResolver(['2026-12-25']), { date: '2026-12-25' })).errors, 'date')).toBe(
      'That date is already in the list',
    );
  });
});
