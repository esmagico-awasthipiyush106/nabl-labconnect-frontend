import { describe, expect, it } from 'vitest';
import {
  BOOKING_STATUSES,
  ROLES,
  allowedActions,
  viewerOf,
  bookingDetailSchema,
  bookingListItemSchema,
  progressIndex,
  type BookingDetail,
  type BookingListItem,
  type BookingStatus,
  type Role,
} from '@/contract';
import { JOURNEY_ACTIONS, WIRED_ACTIONS, nextAction, nextLine, stageTimes } from './next-action';

const NOW = Date.parse('2026-12-01T10:00:00+05:30');
const at = (hours: number) => new Date(NOW + hours * 3_600_000).toISOString();
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const PRICE = {
  sampleCount: 2,
  testsPaise: 170000,
  gstRateBps: 1800,
  gstPaise: 30600,
  platformFeeRateBps: 300,
  platformFeePaise: 5100,
  platformFeeGstPaise: 918,
  totalPaise: 206618,
};

/** What a sample's status is while the booking is in `status`. */
function sampleStatusFor(status: BookingStatus): BookingDetail['samples'][number]['status'] {
  switch (status) {
    case 'REQUESTED':
    case 'COUNTERED':
    case 'REJECTED':
    case 'EXPIRED':
    case 'WITHDRAWN':
      return 'requested';
    case 'DEVIATION_PENDING':
      return 'deviation';
    case 'IN_TESTING':
      return 'in_testing';
    case 'RELEASED':
    case 'DISPUTED':
    case 'CLOSED':
      return 'released';
    case 'INTAKE_REJECTED':
      return 'intake_rejected';
    case 'CANCELLED':
      return 'cancelled';
    default:
      return 'accepted';
  }
}

function sample(n: number, seq: number, name: string, status: BookingStatus): BookingDetail['samples'][number] {
  return {
    id: id(n),
    seq,
    sampleRef: `LS-24801-S${seq}`,
    name,
    grade: seq === 1 ? 'Fe 550D' : null,
    quantity: seq === 1 ? '3 pieces × 600 mm' : null,
    status: sampleStatusFor(status),
    rejectReason: null,
    rejectNote: null,
    testsPaise: 85000,
    totalPaise: 103309,
    requestForm: null,
    labSampleId: null,
    intake: null,
  };
}

function detail(status: BookingStatus, role: Role, over: Partial<BookingDetail> = {}): BookingDetail {
  const booking: BookingDetail = {
    id: id(1),
    code: 'LS-24801',
    status,
    hazardClass: 'none',
    dispatchMode: 'courier',
    requestedDate: '2026-12-04',
    notes: null,
    rejectReason: null,
    rejectNote: null,
    cancelledBy: null,
    cancelReason: null,
    flags: [],
    deadlines: {
      labRespondBy: at(3.5),
      counterRespondBy: null,
      payBy: at(43),
      disputeUntil: '2026-12-25T10:00:00+05:30',
      reportDueDate: '2026-12-09',
    },
    progress: { step: progressIndex(status), exited: false },
    lab: {
      id: id(3),
      name: 'Sigma Testing Laboratories',
      address: 'Plot 214, Naroda GIDC',
      city: 'Ahmedabad',
      nablCertNo: 'TC-7781',
      receivingHours: 'Mon to Sat, 9:30 am to 6 pm',
    },
    buyer: {
      orgId: id(4),
      orgName: 'Apex Auto Components Pvt Ltd',
      contactName: 'Ramesh Kulkarni',
      site: { id: id(5), label: 'Chakan plant, Pune', address: 'Gat No. 312', city: 'Pune', pincode: '410501' },
    },
    lines: [
      { id: id(6), sampleId: id(8), scopeLineId: id(7), parameter: 'Tensile strength, yield stress', product: 'Steel bars', method: 'IS 1608', unitPricePaise: 85000, tatDays: 3, isAccredited: true },
    ],
    samples: [
      sample(8, 1, 'TMT bars, 16 mm', status),
      sample(9, 2, 'MS plate, 10 mm', status),
    ],
    counter: null,
    documents: [],
    price: PRICE,
    payment: null,
    refund: null,
    dispatch: null,
    intake: null,
    reports: [],
    dispute: null,
    rating: null,
    events: [
      { id: id(10), type: 'submit', text: 'Booking requested', actorRole: 'buyer', actorName: 'Ramesh Kulkarni', fromStatus: null, toStatus: 'REQUESTED', sampleId: null, createdAt: at(-1) },
    ],
    allowedActions: allowedActions(status, viewerOf(role)),
    createdAt: at(-1),
    updatedAt: at(-1),
    ...over,
  };
  return bookingDetailSchema.parse(booking);
}

const COUNTER: NonNullable<BookingDetail['counter']> = {
  proposedDate: '2026-12-07',
  priceAdjustmentPaise: 50000,
  proposedQtyPerSample: null,
  note: 'Our next free slot is 7 Dec.',
  status: 'pending',
  respondBy: at(20),
  createdAt: at(-0.5),
};

const REPORT: BookingDetail['reports'][number] = {
  id: id(20),
  bookingId: id(1),
  ulr: 'TC778126000000123F',
  reportNumber: 'LAB/2026/0041',
  version: 1,
  status: 'released',
  sampleId: null,
  sampleRef: null,
  sha256: 'a'.repeat(64),
  fileName: 'report.pdf',
  sizeBytes: 1000,
  uploadedAt: at(-30),
  releasedAt: at(-24),
  releasedByName: 'Dr. Meera Shah',
  amendmentReason: null,
};

const actions = (booking: BookingDetail, role: Role) => nextAction(booking, role, NOW).buttons.map((b) => b.action);

describe('next action: buyer', () => {
  it('waits for the lab and may withdraw', () => {
    const next = nextAction(detail('REQUESTED', 'buyer'), 'buyer', NOW);
    expect(next).toMatchObject({ tone: 'calm', title: 'Waiting for Sigma Testing Laboratories' });
    expect(next.lines[0]).toBe('The lab replies within 3 h 30 min. If it doesn’t, the request expires and we suggest other labs.');
    expect(next.buttons).toEqual([{ action: 'withdraw', label: 'Withdraw request'}]);
  });

  it('says so once the reply deadline has passed, and offers nothing the API no longer allows', () => {
    const late = detail('REQUESTED', 'buyer', { deadlines: { ...detail('REQUESTED', 'buyer').deadlines, labRespondBy: at(-1) } });
    expect(nextAction(late, 'buyer', NOW).lines[0]).toContain('time to reply has passed');
  });

  it('answers a counter', () => {
    const booking = detail('COUNTERED', 'buyer', { counter: COUNTER });
    const next = nextAction(booking, 'buyer', NOW);
    expect(next.tone).toBe('action');
    expect(next.title).toBe('The lab proposed changes');
    expect(next.lines).toEqual([
      'New arrival date: 7 Dec 2026 · price change: +₹500',
      '“Our next free slot is 7 Dec.”',
      'Reply within 20 h 0 min.',
    ]);
    expect(next.buttons.map((b) => [b.action, b.label, b.variant])).toEqual([
      ['accept_counter', 'Accept changes', 'primary'],
      ['decline_counter', 'Decline', undefined],
    ]);
  });

  it('pays or cancels after acceptance', () => {
    const next = nextAction(detail('ACCEPTED', 'buyer'), 'buyer', NOW);
    expect(next.title).toBe('Pay ₹2,066.18 to confirm');
    expect(next.lines[0]).toContain('Pay by 3 Dec, 5:00 am (43 h 0 min left)');
    expect(next.lines).toHaveLength(1);
    expect(next.buttons).toEqual([
      { action: 'pay', label: 'Pay now', variant: 'primary'},
      { action: 'cancel', label: 'Cancel booking'},
    ]);
  });

  it('names the samples the lab did not accept', () => {
    const base = detail('ACCEPTED', 'buyer');
    const partly = detail('ACCEPTED', 'buyer', {
      samples: [base.samples[0]!, { ...base.samples[1]!, status: 'rejected', rejectReason: 'not_applicable', rejectNote: null }],
    });
    const next = nextAction(partly, 'buyer', NOW);
    expect(next.lines[0]).toMatch(/^Sigma Testing Laboratories accepted 1 of 2 samples\./);
    expect(next.lines[1]).toBe('Not accepted: MS plate, 10 mm (test not applicable to this sample). You don’t pay for it.');
  });

  it('offers other labs after a rejection or an expiry, not after a withdrawal', () => {
    const rejected = detail('REJECTED', 'buyer', { rejectReason: 'no_capacity', rejectNote: 'Full until January' });
    const next = nextAction(rejected, 'buyer', NOW);
    expect(next).toMatchObject({ tone: 'bad', title: 'Rejected by lab' });
    expect(next.lines).toEqual(['No capacity on the requested date: Full until January.', 'No payment was taken.']);
    expect(next.buttons).toEqual([
      { action: 'alternatives', label: 'See other labs for these tests', variant: 'primary'},
    ]);
    expect(actions(detail('EXPIRED', 'buyer'), 'buyer')).toEqual(['alternatives']);
    expect(actions(detail('WITHDRAWN', 'buyer'), 'buyer')).toEqual([]);
    expect(actions(detail('REJECTED', 'lab'), 'lab')).toEqual([]);
  });

  it('mentions the refund of a cancelled paid booking', () => {
    const cancelled = detail('CANCELLED', 'buyer', {
      cancelledBy: 'lab',
      cancelReason: 'Equipment breakdown',
      refund: { id: id(30), trigger: 'lab_cancel', amountPaise: 206618, feeWithheldPaise: 0, status: 'pending', createdAt: at(-1), processedAt: null },
    });
    expect(nextAction(cancelled, 'buyer', NOW).lines).toEqual([
      'Cancelled by the lab: Equipment breakdown.',
      'Refund of ₹2,066.18 is pending.',
    ]);
  });

  it('shows the journey steps in order', () => {
    expect(actions(detail('PAID', 'buyer'), 'buyer')).toEqual(['view_slips', 'record_dispatch', 'cancel_paid']);
    expect(actions(detail('SHIPPED', 'buyer'), 'buyer')).toEqual(['view_slips', 'update_dispatch']);
    expect(actions(detail('DEVIATION_PENDING', 'buyer'), 'buyer')).toEqual(['consent_deviation', 'decline_deviation']);
    expect(actions(detail('IN_TESTING', 'buyer'), 'buyer')).toEqual([]);
    const released = detail('RELEASED', 'buyer', { reports: [REPORT] });
    expect(actions(released, 'buyer')).toEqual(['download_report', 'create_share_link', 'confirm_satisfied', 'raise_dispute', 'rate']);
    expect(nextAction(released, 'buyer', NOW).lines[0]).toContain('ULR TC778126000000123F');
    expect(nextAction(detail('IN_TESTING', 'buyer'), 'buyer', NOW).lines).toEqual(['Reports expected by 9 Dec 2026.']);
    const base = detail('IN_TESTING', 'buyer');
    const partly = detail('IN_TESTING', 'buyer', { samples: [{ ...base.samples[0]!, status: 'released' }, base.samples[1]!] });
    expect(nextAction(partly, 'buyer', NOW).lines[0]).toBe('1 of 2 reports released. Open them under Reports below.');
  });

  it('notes when the lab settled the dispute itself (section 7.2)', () => {
    const dispute = {
      id: id(40),
      reason: 'result_looks_wrong',
      note: 'The result looks off.',
      status: 'closed',
      raisedAt: at(-3),
      adminNote: 'Reissued as version 2.',
      closedByRole: 'lab',
      closedAt: at(-1),
    } as const;
    const closed = detail('CLOSED', 'buyer', { dispute });
    expect(nextAction(closed, 'buyer', NOW).lines[0]).toBe('Dispute settled by the lab: “Reissued as version 2.”');
  });

  it('lists the samples in deviation', () => {
    const base = detail('DEVIATION_PENDING', 'buyer');
    const booking = detail('DEVIATION_PENDING', 'buyer', {
      samples: [
        { ...base.samples[0]!, intake: { outcome: 'deviation', checklist: null, note: 'Intake found: seal broken.' } },
        { ...base.samples[1]!, status: 'in_testing' },
      ],
    });
    expect(nextAction(booking, 'buyer', NOW).lines[0]).toBe('TMT bars, 16 mm, Fe 550D: Intake found: seal broken.');
    expect(nextAction(booking, 'buyer', NOW).lines).toHaveLength(2);
  });

  it('turns red when the sample has not arrived', () => {
    const late = detail('SHIPPED', 'buyer', { flags: ['not_arrived'] });
    expect(nextAction(late, 'buyer', NOW)).toMatchObject({ tone: 'bad', title: 'On its way to the lab' });
  });
});

describe('next action: lab', () => {
  it('decides a new request', () => {
    const next = nextAction(detail('REQUESTED', 'lab'), 'lab', NOW);
    expect(next.title).toBe('Reply within 3 h 30 min');
    expect(next.lines).toEqual([
      'Apex Auto Components Pvt Ltd wants 1 test on 2 samples (TMT bars, 16 mm + 1 more), arriving 4 Dec 2026.',
      'Accept or reject each sample. A rejected sample drops out of the price.',
    ]);
    expect(next.buttons.map((b) => [b.action, b.label, b.variant])).toEqual([
      ['accept', 'Review and accept', 'primary'],
      ['reject', 'Reject request', 'danger'],
    ]);
  });

  it('names the hazard', () => {
    expect(nextAction(detail('REQUESTED', 'lab', { hazardClass: 'flammable' }), 'lab', NOW).lines[0]).toMatch(/Hazard: Flammable\.$/);
  });

  it('asks for the price of “price on request” tests when accepting', () => {
    const base = detail('REQUESTED', 'lab');
    const unpriced = detail('REQUESTED', 'lab', { lines: [{ ...base.lines[0]!, unitPricePaise: null }] });
    const next = nextAction(unpriced, 'lab', NOW);
    expect(next.buttons[0]).toMatchObject({ action: 'accept' });
    expect(next.buttons[0]!.disabledReason).toBeUndefined();
    expect(next.lines[2]).toContain('price on request');
  });

  it('offers nothing once the reply deadline has passed', () => {
    const late = detail('REQUESTED', 'lab', { allowedActions: allowedActions('REQUESTED', 'lab', { deadlinePassed: true }) });
    expect(actions(late, 'lab')).toEqual([]);
  });

  it('waits on the buyer after a counter and after accepting', () => {
    expect(nextAction(detail('COUNTERED', 'lab', { counter: COUNTER }), 'lab', NOW)).toMatchObject({
      tone: 'calm',
      title: 'Waiting for the buyer',
      lines: ['You proposed changes (7 Dec 2026). The buyer has 20 h 0 min to reply.'],
      buttons: [],
    });
    expect(nextAction(detail('ACCEPTED', 'lab'), 'lab', NOW)).toMatchObject({ tone: 'calm', title: 'Waiting for payment', buttons: [] });
  });

  it('shows the journey steps', () => {
    expect(actions(detail('PAID', 'lab'), 'lab')).toEqual(['lab_cancel']);
    expect(actions(detail('SHIPPED', 'lab'), 'lab')).toEqual(['check_in', 'lab_cancel']);
    expect(actions(detail('IN_TESTING', 'lab'), 'lab')).toEqual(['upload_report']);
    expect(actions(detail('RELEASED', 'lab', { reports: [REPORT] }), 'lab')).toEqual(['download_report', 'amend_report']);
  });

  it('lets the lab clarify, amend or settle a dispute', () => {
    const disputed = detail('DISPUTED', 'lab', { reports: [REPORT] });
    expect(actions(disputed, 'lab')).toEqual(['download_report', 'clarify_dispute', 'amend_report', 'settle_dispute']);
    expect(nextAction(disputed, 'lab', NOW)).toMatchObject({ tone: 'action', title: 'Buyer raised a dispute' });
  });
});

describe('next action: admin', () => {
  it('resolves disputes and uses controls elsewhere', () => {
    const dispute = { id: id(40), reason: 'result_looks_wrong', note: 'Our test shows 590 MPa.', status: 'open', raisedAt: at(-2), adminNote: null, closedByRole: null, closedAt: null } as const;
    const disputed = nextAction(detail('DISPUTED', 'qci_super_admin', { dispute }), 'qci_super_admin', NOW);
    expect(disputed).toMatchObject({ tone: 'action', title: 'Dispute to resolve', lines: ['“Our test shows 590 MPa.” (Result looks wrong)'] });
    expect(disputed.buttons.map((b) => b.action)).toEqual(['close_dispute']);

    const paid = nextAction(detail('PAID', 'qci_super_admin'), 'qci_super_admin', NOW);
    expect(paid).toMatchObject({ tone: 'calm', title: 'Admin controls' });
    expect(paid.buttons.map((b) => b.action)).toEqual(['admin_cancel']);

    const flagged = detail('PAID', 'qci_super_admin', { flags: ['not_dispatched'], allowedActions: allowedActions('PAID', 'admin', { flags: ['not_dispatched'] }) });
    expect(nextAction(flagged, 'qci_super_admin', NOW).tone).toBe('action');
    expect(actions(flagged, 'qci_super_admin')).toEqual(['clear_flags', 'admin_cancel']);
  });
});

describe('next action: every role and status', () => {
  it('always has a title, and shows only buttons the API allows', () => {
    const known = new Set<string>([...WIRED_ACTIONS, ...JOURNEY_ACTIONS]);
    for (const role of ROLES) {
      for (const status of BOOKING_STATUSES) {
        const none = nextAction(detail(status, role, { allowedActions: [] }), role, NOW);
        expect(none.title, `${role} ${status}`).not.toBe('');
        expect(none.buttons.filter((b) => b.action !== 'alternatives'), `${role} ${status}`).toEqual([]);
        for (const button of nextAction(detail(status, role), role, NOW).buttons) {
          expect(known.has(button.action)).toBe(true);
        }
      }
    }
  });

  it('wires every action the box can show', () => {
    const shown = new Set<string>();
    for (const role of ROLES) {
      for (const status of BOOKING_STATUSES) {
        const busy = { flags: ['not_dispatched'] as const, refundPending: true };
        const booking = detail(status, role, { flags: [...busy.flags], allowedActions: allowedActions(status, viewerOf(role), busy) });
        for (const button of nextAction(booking, role, NOW).buttons) shown.add(button.action);
      }
    }
    expect([...shown].sort()).toEqual([...WIRED_ACTIONS, ...JOURNEY_ACTIONS].sort());
  });
});

function row(status: BookingStatus, over: Partial<BookingListItem> = {}): BookingListItem {
  const booking = detail(status, 'buyer');
  return bookingListItemSchema.parse({
    id: booking.id,
    code: booking.code,
    status,
    samples: booking.samples.map(({ id: sampleId, seq, sampleRef, name, status: sampleStatus }) => ({
      id: sampleId,
      seq,
      sampleRef,
      name,
      status: sampleStatus,
    })),
    hazardClass: 'none',
    dispatchMode: 'courier',
    requestedDate: booking.requestedDate,
    lines: [{ sampleId: id(8), parameter: 'Tensile strength', method: 'IS 1608', unitPricePaise: 85000, isAccredited: true }],
    lab: { id: booking.lab.id, name: booking.lab.name },
    buyer: { orgId: booking.buyer.orgId, orgName: booking.buyer.orgName },
    flags: [],
    needsAction: false,
    progress: booking.progress,
    deadlines: { ...booking.deadlines, counterRespondBy: at(20) },
    testsPaise: 170000,
    totalPaise: 206618,
    dispatch: null,
    labSampleIds: [],
    reports: [],
    refund: null,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
    ...over,
  });
}

describe('booking row: what happens next', () => {
  it('words the waiting states per role', () => {
    expect(nextLine(row('REQUESTED'), 'buyer', NOW)).toBe('Lab replies within 3 h 30 min');
    expect(nextLine(row('REQUESTED'), 'lab', NOW)).toBe('Reply within 3 h 30 min');
    expect(nextLine(row('COUNTERED'), 'buyer', NOW)).toBe('Answer the proposal (20 h 0 min left)');
    expect(nextLine(row('COUNTERED'), 'lab', NOW)).toBe('Waiting for buyer');
    expect(nextLine(row('ACCEPTED'), 'buyer', NOW)).toBe('Pay by 3 Dec, 5:00 am');
    expect(nextLine(row('ACCEPTED'), 'lab', NOW)).toBe('Payment due 3 Dec, 5:00 am');
    expect(nextLine(row('PAID'), 'buyer', NOW)).toBe('Send the samples by 4 Dec 2026');
    expect(nextLine(row('PAID'), 'qci_super_admin', NOW)).toBe('Samples due 4 Dec 2026');
  });

  it('shows dispatch, report and refund facts', () => {
    const dispatch = { mode: 'courier', courierName: 'Blue Dart', awbNo: '81234567890', expectedArrival: '2026-12-03' } as const;
    expect(nextLine(row('SHIPPED', { dispatch }), 'lab', NOW)).toBe('Blue Dart 81234567890, due 3 Dec 2026');
    expect(nextLine(row('AWAITING_DROP', { dispatch: { ...dispatch, mode: 'in_person', courierName: null, awbNo: null } }), 'lab', NOW)).toBe(
      'Drop-off on 3 Dec 2026',
    );
    expect(nextLine(row('IN_TESTING'), 'buyer', NOW)).toBe('Report expected by 9 Dec 2026');
    const reports = [{ id: id(20), ulr: 'TC778126000000123F', reportNumber: 'LAB/2026/0041', version: 1, sampleRef: null, releasedAt: at(-24) }];
    expect(nextLine(row('RELEASED', { reports }), 'buyer', NOW)).toBe('ULR TC778126000000123F');
    expect(nextLine(row('WITHDRAWN'), 'buyer', NOW)).toBe('No payment taken');
    expect(nextLine(row('CANCELLED', { refund: { amountPaise: 206618, status: 'pending' } }), 'buyer', NOW)).toBe(
      'Refund ₹2,066.18 pending',
    );
  });
});

describe('progress track times', () => {
  it('reads each stage from the events', () => {
    const base = detail('PAID', 'buyer');
    const event = (n: number, toStatus: BookingStatus, hours: number) => ({ ...base.events[0], id: id(n), toStatus, createdAt: at(hours) });
    const times = stageTimes({ ...base, events: [base.events[0], event(51, 'ACCEPTED', 1), event(52, 'PAID', 2)] });
    expect(times).toEqual([base.createdAt, at(1), at(2), null, null, null, null]);
  });
});
