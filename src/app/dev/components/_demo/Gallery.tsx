'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { BOOKING_STATUSES, ROLES } from '@/contract';
import {
  BookingRow,
  MiniTrack,
  NextActionBox,
  PriceBreakdown,
  ProgressTrack,
  SampleSlip,
  SampleSlipSheet,
  StatusChip,
  Timeline,
} from '@/components/booking';
import { CertChip } from '@/components/lab';
import { ROLE_LABEL, SideNavView, ThemeSegment, type NavBadges } from '@/components/shell';
import {
  Banner,
  Button,
  ButtonLink,
  Checkbox,
  Chip,
  Drawer,
  EmptyState,
  ErrorState,
  Field,
  FieldGrid,
  FileListUpload,
  FileUpload,
  FilterChip,
  FilterRow,
  FormError,
  ICON_NAMES,
  Icon,
  IconButton,
  Input,
  KeyValue,
  Loading,
  Modal,
  PageHeader,
  Pager,
  Panel,
  PanelBody,
  PanelFooter,
  PanelHeader,
  Row,
  SegmentedControl,
  Select,
  Stat,
  StatGrid,
  Table,
  Td,
  Textarea,
  Th,
  TwoColumn,
  useToast,
  type ChipTone,
} from '@/components/ui';
import type { Role } from '@/contract';
import { formatDate, formatDateTime, formatINR, plural, timeLeft } from '@/lib/format';
import { BookingDetailDemo } from './BookingDetailDemo';
import { SearchResultsDemo } from './SearchResultsDemo';
import { BOOKINGS, NOW, bookingTests, labById, totals, type DemoBooking } from './seed';

/* ---------- helpers ---------- */

function Section({ id, title, note, children }: { id: string; title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="mt-10 scroll-mt-20">
      <h2 className="mb-1">{title}</h2>
      {note ? <p className="mb-3 max-w-[80ch] text-[13px] text-muted">{note}</p> : <div className="mb-3" />}
      {children}
    </section>
  );
}

function Sub({ children }: { children: ReactNode }) {
  return <h3 className="mt-5 mb-2 text-muted">{children}</h3>;
}

const SECTIONS = [
  ['tokens', 'Tokens'],
  ['buttons', 'Buttons'],
  ['chips', 'Chips'],
  ['panels', 'Panels and data'],
  ['forms', 'Forms'],
  ['feedback', 'Feedback'],
  ['overlays', 'Modal and drawer'],
  ['booking', 'Booking parts'],
  ['shell', 'Navigation'],
  ['icons', 'Icons'],
  ['search-demo', 'Search results'],
  ['booking-demo', 'Booking detail'],
] as const;

const SWATCHES: [name: string, box: string][] = [
  ['bg', 'bg-bg'],
  ['surface', 'bg-surface'],
  ['surface-2', 'bg-surface-2'],
  ['ink', 'bg-ink'],
  ['muted', 'bg-muted'],
  ['line', 'bg-line'],
  ['accent', 'bg-accent'],
  ['accent-ink', 'bg-accent-ink'],
  ['accent-soft', 'bg-accent-soft'],
  ['brand', 'bg-brand'],
  ['gold', 'bg-gold'],
  ['gold-soft', 'bg-gold-soft'],
  ['good', 'bg-good'],
  ['good-soft', 'bg-good-soft'],
  ['warn', 'bg-warn'],
  ['warn-soft', 'bg-warn-soft'],
  ['bad', 'bg-bad'],
  ['bad-soft', 'bg-bad-soft'],
  ['info', 'bg-info'],
  ['info-soft', 'bg-info-soft'],
];

const CHIP_TONES: [ChipTone, string][] = [
  ['neutral', 'Withdrawn'],
  ['info', 'In transit'],
  ['warn', 'Awaiting payment'],
  ['good', 'Paid'],
  ['bad', 'Flagged'],
  ['gold', 'NABL TC-7781'],
  ['accent', 'Ready to send'],
];

/** What the buyer's list row says under the lab name, per status (the prototype's nextLine). */
function nextLine(booking: DemoBooking): string {
  switch (booking.status) {
    case 'REQUESTED':
      return `Lab replies within ${timeLeft(booking.labRespondBy, NOW)}`;
    case 'COUNTERED':
      return `Answer the proposal (${timeLeft(booking.counter?.respondBy, NOW)})`;
    case 'ACCEPTED':
      return `Pay by ${formatDateTime(booking.payBy)}`;
    case 'PAID':
      return `Send the sample by ${formatDate(booking.expectedArrival)}`;
    case 'SHIPPED':
      return `${booking.dispatch?.courier} ${booking.dispatch?.awb}, due ${formatDate(booking.dispatch?.eta)}`;
    case 'IN_TESTING':
      return 'Report expected by 3 Dec 2026';
    case 'RELEASED':
      return `ULR ${booking.report?.ulr}`;
    default:
      return '';
  }
}

const NAV_BADGES: Record<Role, NavBadges> = {
  buyer: { '/bookings': 3 },
  lab: { '/lab/requests': 1, '/lab/intake': 2, '/lab/testing': 1 },
  qci_super_admin: { '/admin/applications': 1, '/admin/disputes': 1, '/admin/refunds': 2 },
  msme_admin: { '/admin/disputes': 1 },
};

const NAV_CURRENT: Record<Role, string> = {
  buyer: '/bookings',
  lab: '/lab/requests',
  qci_super_admin: '/admin',
  msme_admin: '/admin',
};

/* ---------- form demo (React Hook Form + Zod) ---------- */

const dispatchSchema = z.object({
  courier: z.string().trim().min(1, 'Enter the courier’s name'),
  awb: z.string().trim().min(6, 'Enter the AWB number printed on the receipt (at least 6 characters)'),
  eta: z.iso.date('Choose the date the sample should arrive'),
  notes: z.string().trim().max(200).optional(),
  confirmed: z.literal(true, 'Confirm that the count and batch match the booking'),
});
type DispatchForm = z.input<typeof dispatchSchema>;

function DispatchFormDemo() {
  const { toast } = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DispatchForm>({
    resolver: zodResolver(dispatchSchema),
    defaultValues: { courier: 'Blue Dart', awb: '', eta: '', notes: '' },
  });
  return (
    <Panel>
      <PanelHeader>
        <h2>Record dispatch</h2>
        <Chip tone="accent">React Hook Form + Zod</Chip>
      </PanelHeader>
      <form noValidate onSubmit={handleSubmit(() => toast('Dispatch recorded (demo only).'))}>
        <PanelBody>
          <FieldGrid>
            <Field label="Courier" error={errors.courier?.message}>
              <Input {...register('courier')} />
            </Field>
            <Field label="AWB number" hint="As printed on the courier receipt" error={errors.awb?.message}>
              <Input {...register('awb')} placeholder="81234567890" />
            </Field>
            <Field label="Arriving on" error={errors.eta?.message}>
              <Input type="date" {...register('eta')} />
            </Field>
            <Field label="Notes for the lab" optional error={errors.notes?.message}>
              <Textarea {...register('notes')} placeholder="e.g. Fragile, keep upright" />
            </Field>
            <div className="col-span-full">
              <Checkbox {...register('confirmed')}>
                I am sending 2 samples of batch HT-2611-07, as booked.
              </Checkbox>
              <FormError>{errors.confirmed?.message}</FormError>
            </div>
          </FieldGrid>
        </PanelBody>
        <PanelFooter>
          <span className="text-[13px] text-muted">Submit it empty to see the error states.</span>
          <Button variant="primary" type="submit">
            <Icon name="truck" size={16} /> Record dispatch
          </Button>
        </PanelFooter>
      </form>
    </Panel>
  );
}

/* ---------- the page ---------- */

export function Gallery() {
  const { toast } = useToast();
  const [modal, setModal] = useState<'none' | 'plain' | 'wide' | 'form'>('none');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mode, setMode] = useState<'courier' | 'in_person'>('courier');
  const [filter, setFilter] = useState('all');
  const [file, setFile] = useState<File | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [documents, setDocuments] = useState<File[]>([]);
  const [page, setPage] = useState(2);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);
  const closeModal = () => setModal('none');

  const slipBooking = BOOKINGS.find((entry) => entry.code === 'LS-24803') ?? BOOKINGS[0];
  const slipLab = labById(slipBooking.labId);
  const counterBooking = BOOKINGS.find((entry) => entry.code === 'LS-24809') ?? BOOKINGS[0];
  const counterTotals = totals({ ...counterBooking, priceAdjustmentPaise: 40000 });

  return (
    <>
      <PageHeader
        title="Component showcase"
        sub="Every shared component with Lab Connect content from the prototype’s demo data, for side-by-side comparison with Lab_Connect_Prototype.html. Development only."
      />
      <nav aria-label="Sections" className="flex flex-wrap gap-2">
        {SECTIONS.map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            className="rounded-full border border-line bg-surface px-[13px] py-[5px] text-[13px] text-muted no-underline"
          >
            {label}
          </a>
        ))}
        <ButtonLink href="/dev/components/search" variant="link" size="sm">
          Search in the app shell
        </ButtonLink>
        <ButtonLink href="/dev/components/booking" variant="link" size="sm">
          Booking in the app shell
        </ButtonLink>
      </nav>

      {/* ---------------- tokens ---------------- */}
      <Section
        id="tokens"
        title="Tokens and type"
        note="Each swatch is a Tailwind utility backed by the CSS variable of the same name. Switch the appearance to check both themes."
      >
        <ThemeSegment className="mb-4 max-w-[320px]" />
        <div className="grid grid-cols-[repeat(auto-fill,minmax(128px,1fr))] gap-3">
          {SWATCHES.map(([name, box]) => (
            <div key={name} className="overflow-hidden rounded-[10px] border border-line bg-surface">
              <div className={`h-12 border-b border-line ${box}`} />
              <div className="px-[10px] py-[6px] text-[12px] text-muted">{name}</div>
            </div>
          ))}
        </div>
        <Panel className="mt-4">
          <PanelBody className="grid gap-2">
            <h1>Heading 1: Find an accredited lab</h1>
            <h2>Heading 2: Accredited tests</h2>
            <h3>Heading 3: Demo accounts</h3>
            <p>Body, 15px: Attach one slip to each container, then record how you sent it.</p>
            <p className="text-[13px] text-muted">Small muted, 13px: Paid 30 Nov, 2:00 pm by UPI · pay_8f3a21c09d</p>
            <p>
              Tabular numbers: {formatINR(218772)} · {formatINR(12345600)} · 1,11,111 · 81234567890
            </p>
            <p>
              A <a href="#tokens">text link</a> and a focus ring: press Tab to see the 2px accent outline.
            </p>
          </PanelBody>
        </Panel>
      </Section>

      {/* ---------------- buttons ---------------- */}
      <Section id="buttons" title="Buttons">
        <Panel>
          <PanelBody className="grid gap-4">
            <Row>
              <Button variant="primary">Pay now</Button>
              <Button>Withdraw request</Button>
              <Button variant="danger">Cancel booking</Button>
              <Button variant="link">Clear filters</Button>
              <Button variant="primary" disabled>
                Continue to booking
              </Button>
              <Button disabled>Disabled</Button>
            </Row>
            <Row>
              <Button variant="primary" size="sm">
                View tests and book
              </Button>
              <Button size="sm">View</Button>
              <Button variant="danger" size="sm">
                Reject
              </Button>
              <Button variant="link" size="sm">
                Open LS-24802
              </Button>
            </Row>
            <Row>
              <Button variant="primary">
                <Icon name="truck" size={16} /> Record dispatch
              </Button>
              <Button>
                <Icon name="print" size={16} /> Print sample slips
              </Button>
              <ButtonLink href="#buttons" variant="link">
                <Icon name="back" size={16} /> Back to results
              </ButtonLink>
              <ButtonLink href="#buttons">Link styled as a button</ButtonLink>
            </Row>
            <Row>
              <IconButton icon="x" label="Close" />
              <IconButton icon="bell" label="Notifications" count={3} />
              <IconButton icon="print" label="Print" />
              <IconButton icon="sliders" label="Filters">
                <span className="text-[13px]">Filters</span>
              </IconButton>
            </Row>
            <div className="flex flex-wrap items-center gap-[10px] rounded-lg bg-brand p-3">
              <IconButton icon="bell" label="Notifications" onBrand count={2} />
              <IconButton icon="auto" label="Appearance" onBrand />
              <Button variant="onBrand" size="sm">
                Sign in
              </Button>
              <Button variant="inverse">
                <Icon name="shield" /> Verify a report
              </Button>
            </div>
          </PanelBody>
        </Panel>
      </Section>

      {/* ---------------- chips ---------------- */}
      <Section id="chips" title="Chips">
        <Panel>
          <PanelBody className="grid gap-4">
            <Row>
              {CHIP_TONES.map(([tone, label]) => (
                <Chip key={tone} tone={tone}>
                  {tone === 'gold' ? <Icon name="shield" size={14} /> : null}
                  {label}
                </Chip>
              ))}
            </Row>
            <div>
              <Sub>Status chip for every booking status (from the contract)</Sub>
              <Row>
                {BOOKING_STATUSES.map((status) => (
                  <StatusChip key={status} status={status} />
                ))}
                <StatusChip status="DEVIATION_PENDING" viewer="buyer" />
              </Row>
            </div>
            <div>
              <Sub>Filter chips</Sub>
              <FilterRow className="mb-0">
                {[
                  ['all', 'All (7)'],
                  ['action', 'Needs your action (3)'],
                  ['progress', 'In progress (3)'],
                  ['done', 'Completed (1)'],
                  ['ended', 'Cancelled or expired (0)'],
                ].map(([key, label]) => (
                  <FilterChip key={key} on={filter === key} onClick={() => setFilter(key)}>
                    {label}
                  </FilterChip>
                ))}
              </FilterRow>
            </div>
          </PanelBody>
        </Panel>
      </Section>

      {/* ---------------- panels and data ---------------- */}
      <Section id="panels" title="Panels and data">
        <StatGrid>
          <Stat value="2" label="Waiting on a lab or buyer reply" />
          <Stat value="1" label="Awaiting payment" />
          <Stat value="2" label="Sample on its way" />
          <Stat value="1" label="In testing" />
          <Stat value="2" label="Reports released" />
          <Stat value="1" label="Exceptions" tone="bad" />
        </StatGrid>
        <TwoColumn>
          <Panel>
            <PanelHeader>
              <h2 className="flex-1">Accredited tests</h2>
              <span className="text-[13px] text-muted">Select the tests you need</span>
            </PanelHeader>
            <Table>
              <thead>
                <tr>
                  <Th>
                    <span className="sr-only">Select</span>
                  </Th>
                  <Th>Test</Th>
                  <Th>Method</Th>
                  <Th num>Price per sample</Th>
                  <Th num>Turnaround</Th>
                </tr>
              </thead>
              <tbody>
                {labById('L1').tests.map((test, index) => (
                  <tr key={test.id}>
                    <Td>
                      <Checkbox aria-label={`Select ${test.parameter}`} defaultChecked={index === 0 || index === 2} />
                    </Td>
                    <Td>
                      <span className="font-medium">{test.parameter}</span>
                      <div className="text-[13px] text-muted">
                        {test.product} · {test.discipline} · sample: {test.sampleNeeded}
                      </div>
                    </Td>
                    <Td className="text-[13px]">{test.method}</Td>
                    <Td num>{formatINR(test.pricePaise)}</Td>
                    <Td num>{plural(test.tatDays, "day")}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <PanelFooter>
              <span>
                2 tests · <b>{formatINR(400000)}</b> per sample before tax
              </span>
              <Button variant="primary">Continue to booking</Button>
            </PanelFooter>
          </Panel>
          <div>
            <Panel>
              <PanelHeader>
                <h2>About this lab</h2>
              </PanelHeader>
              <PanelBody>
                <KeyValue
                  items={[
                    { label: 'NABL certificate', value: 'TC-7781, valid till 14 Aug 2027' },
                    { label: 'Disciplines', value: 'Mechanical, Chemical' },
                    { label: 'Receiving hours', value: 'Mon to Sat, 9:30 am to 6 pm' },
                    {
                      label: 'Sample delivery',
                      value: 'You send the sample: drop it in person or use your own courier.',
                    },
                  ]}
                />
              </PanelBody>
            </Panel>
            <Panel>
              <PanelHeader>
                <h2>Reports</h2>
              </PanelHeader>
              <EmptyState title="No reports yet.">Reports appear here as soon as a lab releases them.</EmptyState>
            </Panel>
          </div>
        </TwoColumn>
      </Section>

      {/* ---------------- forms ---------------- */}
      <Section id="forms" title="Forms">
        <TwoColumn>
          <DispatchFormDemo />
          <Panel>
            <PanelHeader>
              <h2>Other controls</h2>
            </PanelHeader>
            <PanelBody className="grid gap-[14px]">
              <Field label="How will you send the sample?">
                <SegmentedControl
                  value={mode}
                  onChange={setMode}
                  options={[
                    { value: 'courier', label: 'Own courier' },
                    { value: 'in_person', label: 'In person' },
                  ]}
                />
              </Field>
              <Field label="Hazard class">
                <Select defaultValue="none">
                  <option value="none">None</option>
                  <option value="flammable">Flammable</option>
                  <option value="corrosive">Corrosive</option>
                  <option value="toxic">Toxic</option>
                  <option value="other">Other</option>
                </Select>
              </Field>
              <Field label="Sample count" error="Enter a whole number from 1 to 20">
                <Input defaultValue="0" inputMode="numeric" />
              </Field>
              <Field label="Lab’s test request form" hint="Download the lab’s form, fill it in, and upload it here.">
                <FileUpload value={file} onChange={setFile} />
              </Field>
              <Field label="Intake photo" optional>
                <FileUpload value={photo} onChange={setPhoto} kinds={['image', 'pdf']} maxBytes={5 * 1024 * 1024} />
              </Field>
              <Field label="Supporting documents" optional hint="Several files, one after another.">
                <FileListUpload value={documents} onChange={setDocuments} kinds={['pdf', 'image']} maxFiles={3} />
              </Field>
              <Checkbox defaultChecked>Seal intact</Checkbox>
              <Checkbox>Quantity matches the booking</Checkbox>
              <Input disabled defaultValue="HT-2611-07 (batch cannot be edited after dispatch)" aria-label="Batch" />
            </PanelBody>
          </Panel>
        </TwoColumn>
      </Section>

      {/* ---------------- feedback ---------------- */}
      <Section id="feedback" title="Feedback">
        <Banner tone="info" title="Lab reply timer.">
          Sigma Testing Laboratories has 3 h 0 min left to answer LS-24801.
        </Banner>
        <Banner tone="warn">The NABL certificate expires on 10 Jan 2027. Bookings for later dates may be affected.</Banner>
        <Banner tone="bad" title="Bookings paused.">
          NABL has suspended this lab’s accreditation. It is shown so you can check past reports.
        </Banner>
        <Banner tone="good">Refund ₹1,968.95: buyer cancelled before dispatch (processed)</Banner>
        <Row>
          <Button onClick={() => toast('Dispatch recorded. The lab has been told to expect it.')}>Show a toast</Button>
          <Button variant="danger" onClick={() => toast('The payment window has closed.', { tone: 'bad' })}>
            Show an error toast
          </Button>
        </Row>
        <Panel className="mt-4">
          <EmptyState
            title="Nothing here."
            action={
              <Button variant="primary">
                <Icon name="search" /> Book a test
              </Button>
            }
          >
            Bookings you make appear in this list.
          </EmptyState>
        </Panel>
        <Panel>
          <Loading />
        </Panel>
        <Panel>
          <ErrorState title="Could not load your tests" onRetry={() => toast('Trying again')}>
            We could not reach Lab Connect. Check your internet connection and try again.
          </ErrorState>
        </Panel>
        <Panel>
          <PanelBody>A paged list ends with a pager; it is hidden when everything fits on one page.</PanelBody>
          <Pager page={page} pageSize={20} total={57} onPage={setPage} />
        </Panel>
        <Panel>
          <PanelBody>
            <Row>
              <CertChip today="2026-12-01" lab={{ nablCertNo: 'TC-7781', validTo: '2027-08-14', accreditationStatus: 'active' }} />
              <CertChip today="2026-12-01" lab={{ nablCertNo: 'TC-4417', validTo: '2027-01-10', accreditationStatus: 'active' }} />
              <CertChip today="2026-12-01" lab={{ nablCertNo: 'TC-6120', validTo: '2026-04-12', accreditationStatus: 'active' }} />
              <CertChip today="2026-12-01" lab={{ nablCertNo: 'TC-2205', validTo: '2027-02-01', accreditationStatus: 'suspended' }} />
            </Row>
          </PanelBody>
        </Panel>
      </Section>

      {/* ---------------- overlays ---------------- */}
      <Section
        id="overlays"
        title="Modal and drawer"
        note="Focus moves inside and is trapped; Escape, the close button and a click on the scrim close them; focus returns to the button that opened them. On phones the modal is a bottom sheet."
      >
        <Row>
          <Button onClick={() => setModal('plain')}>Open sample slips</Button>
          <Button onClick={() => setModal('form')}>Open a form modal</Button>
          <Button onClick={() => setModal('wide')}>Open a wide modal</Button>
          <Button onClick={() => setDrawerOpen(true)}>Open the drawer</Button>
        </Row>

        <Modal
          open={modal === 'plain'}
          onClose={closeModal}
          title="Sample slips"
          footer={
            <>
              <Button onClick={() => window.print()}>
                <Icon name="print" size={16} /> Print
              </Button>
              <Button variant="primary" onClick={closeModal}>
                Done
              </Button>
            </>
          }
        >
          <p className="mb-3 text-[13px] text-muted">
            Print and attach one slip to each container. If you can’t print, write the sample reference and batch
            clearly on the container.
          </p>
          <SampleSlipSheet>
            {[1, 2, 3].map((index) => (
              <SampleSlip
                key={index}
                bookingCode={slipBooking.code}
                index={index}
                count={slipBooking.sampleCount}
                quantity={slipBooking.quantity}
                item={slipBooking.item}
                tests={bookingTests(slipBooking).map((test) => test.parameter)}
                deliverTo={{ name: slipLab.name, address: slipLab.address, hours: slipLab.hours }}
                hazard={slipBooking.hazard}
              />
            ))}
          </SampleSlipSheet>
        </Modal>

        <Modal
          open={modal === 'form'}
          onClose={closeModal}
          title="Reject LS-24801"
          onSubmit={(event) => {
            event.preventDefault();
            if (!rejectReason) {
              setRejectError('Choose a reason so the buyer knows why.');
              return;
            }
            setRejectError(null);
            closeModal();
            toast('Request rejected (demo only).');
          }}
          footer={
            <>
              <Button onClick={closeModal}>Keep request</Button>
              <Button variant="danger" type="submit">
                Reject request
              </Button>
            </>
          }
        >
          <div className="grid gap-[14px]">
            <Field label="Reason" error={rejectError}>
              <Select value={rejectReason} onChange={(event) => setRejectReason(event.target.value)}>
                <option value="">Choose a reason</option>
                <option value="no_capacity">No capacity on that date</option>
                <option value="not_applicable">Test does not apply to this item</option>
                <option value="insufficient_info">Not enough information</option>
                <option value="hazardous">Cannot handle this hazard class</option>
                <option value="equipment_down">Equipment unavailable</option>
                <option value="other">Other</option>
              </Select>
            </Field>
            <Field label="Note to the buyer" optional>
              <Textarea placeholder="e.g. Our UTM is under calibration until 8 Dec." />
            </Field>
          </div>
        </Modal>

        <Modal
          open={modal === 'wide'}
          onClose={closeModal}
          wide
          title="LS-24809: lab’s proposal"
          footer={
            <>
              <Button onClick={closeModal}>Decline</Button>
              <Button variant="primary" onClick={closeModal}>
                Accept changes
              </Button>
            </>
          }
        >
          <TwoColumn>
            <KeyValue
              items={[
                { label: 'Lab', value: 'Coromandel Analytical Services' },
                { label: 'New arrival date', value: '7 Dec 2026' },
                { label: 'Price change', value: formatINR(40000, { signed: true }) },
                {
                  label: 'Lab’s note',
                  value:
                    'Our next free slot for lead analysis is 7 Dec. The extra ₹400 covers digestion for high-pigment paints.',
                },
              ]}
            />
            <PriceBreakdown {...counterTotals} priceAdjustmentPaise={40000} labNetPaise={undefined} platformRevenuePaise={undefined} />
          </TwoColumn>
        </Modal>

        <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Notifications and settings">
          <section>
            <h3 className="mb-2">Appearance</h3>
            <ThemeSegment />
          </section>
          <section>
            <h3 className="mb-2">Latest events</h3>
            <Timeline
              small
              events={BOOKINGS.flatMap((entry) =>
                entry.events.map((event) => ({
                  ...event,
                  text: (
                    <>
                      <span className="font-medium">{entry.code}</span> · {event.text}
                    </>
                  ),
                })),
              )
                .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
                .slice(0, 8)}
            />
          </section>
          <section>
            <Button className="w-full" onClick={() => setDrawerOpen(false)}>
              <Icon name="out" size={16} /> Sign out
            </Button>
          </section>
        </Drawer>
      </Section>

      {/* ---------------- booking parts ---------------- */}
      <Section id="booking" title="Booking parts">
        <Sub>Progress track: in progress, complete, and ended early</Sub>
        <Panel>
          <PanelBody className="grid gap-5">
            <ProgressTrack
              status="SHIPPED"
              times={['2026-11-27T10:00:00+05:30', '2026-11-27T12:00:00+05:30', '2026-11-28T10:00:00+05:30']}
            />
            <ProgressTrack
              status="RELEASED"
              times={[
                '2026-11-21T10:00:00+05:30',
                '2026-11-21T12:00:00+05:30',
                '2026-11-22T10:00:00+05:30',
                '2026-11-23T10:00:00+05:30',
                '2026-11-24T10:00:00+05:30',
                '2026-11-24T10:00:00+05:30',
              ]}
            />
            <ProgressTrack
              status="CANCELLED"
              exitedFrom="PAID"
              times={['2026-11-27T10:00:00+05:30', '2026-11-27T12:00:00+05:30']}
            />
            <ProgressTrack status="INTAKE_REJECTED" exitedFrom="DEVIATION_PENDING" />
          </PanelBody>
        </Panel>

        <Sub>Mini track</Sub>
        <Panel>
          <PanelBody>
            <Table>
              <tbody>
                {(
                  [
                    ['REQUESTED', null],
                    ['PAID', null],
                    ['IN_TESTING', null],
                    ['RELEASED', null],
                    ['EXPIRED', 'REQUESTED'],
                    ['CANCELLED', 'SHIPPED'],
                  ] as const
                ).map(([status, exitedFrom]) => (
                  <tr key={status}>
                    <Td>
                      <StatusChip status={status} />
                    </Td>
                    <Td>
                      <MiniTrack status={status} exitedFrom={exitedFrom} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </PanelBody>
        </Panel>

        <Sub>Booking rows (buyer’s list)</Sub>
        <Panel>
          {BOOKINGS.map((entry) => (
            <BookingRow
              key={entry.code}
              href="/dev/components/booking"
              code={entry.code}
              samples={entry.item}
              sampleCount={entry.sampleCount}
              tests={bookingTests(entry).map((test) => test.parameter.split(',')[0])}
              parties={[labById(entry.labId).name]}
              nextLine={nextLine(entry)}
              status={entry.status}
              viewer="buyer"
              flagged={entry.code === 'LS-24804'}
            />
          ))}
        </Panel>

        <Sub>Next-action box: action, calm, bad</Sub>
        <NextActionBox
          className="mt-0"
          title={`Pay ${formatINR(255234)} to confirm`}
          actions={
            <>
              <Button variant="primary">Pay now</Button>
              <Button>Cancel booking</Button>
            </>
          }
        >
          Deccan Materials Lab accepted. Pay by 3 Dec, 5:00 am (43 h 0 min left) or the slot is released. Your money is
          held until the report is released.
        </NextActionBox>
        <NextActionBox tone="calm" title="Waiting for Sigma Testing Laboratories" actions={<Button>Withdraw request</Button>}>
          The lab replies within 3 h 0 min left. If it doesn’t, the request expires and we suggest other labs.
        </NextActionBox>
        <NextActionBox
          tone="bad"
          title="Rejected at intake"
          actions={<Button variant="primary">See other labs for these tests</Button>}
        >
          Seal broken and quantity short. Refund of ₹1,968.95 is pending.
        </NextActionBox>

        <TwoColumn>
          <div>
            <Sub>Sample slip (printable)</Sub>
            <SampleSlip
              bookingCode={slipBooking.code}
              index={2}
              count={slipBooking.sampleCount}
              quantity={slipBooking.quantity}
              item={slipBooking.item}
              tests={bookingTests(slipBooking).map((test) => test.parameter)}
              deliverTo={{ name: slipLab.name, address: slipLab.address, hours: slipLab.hours }}
              hazard={slipBooking.hazard}
            />
            <Sub>Timeline</Sub>
            <Panel>
              <PanelBody>
                <Timeline events={[...BOOKINGS[3].events].reverse()} />
              </PanelBody>
            </Panel>
          </div>
          <div>
            <Sub>Price breakdown: buyer, then admin with a lab adjustment</Sub>
            <Panel>
              <PanelHeader>
                <h2>Payment</h2>
                <Chip tone="good">Paid</Chip>
              </PanelHeader>
              <PanelBody>
                <PriceBreakdown {...totals(slipBooking)} labNetPaise={undefined} platformRevenuePaise={undefined} />
                <p className="mt-[10px] text-[13px] text-muted">
                  Paid 30 Nov, 2:00 pm by UPI · pay_8f3a21c09d. Held until the report is released.
                </p>
              </PanelBody>
            </Panel>
            <Panel>
              <PanelHeader>
                <h2>Payment</h2>
              </PanelHeader>
              <PanelBody>
                <PriceBreakdown {...counterTotals} priceAdjustmentPaise={40000} />
              </PanelBody>
            </Panel>
          </div>
        </TwoColumn>
      </Section>

      {/* ---------------- navigation ---------------- */}
      <Section
        id="shell"
        title="Navigation per role"
        note="The side navigation for each role with sample badges. The top bar and the phone tab bar are fixed to the viewport: see them on the two “in the app shell” pages linked at the top, or sign in as a demo account."
      >
        <div className="grid grid-cols-[repeat(auto-fit,minmax(236px,1fr))] gap-4">
          {ROLES.map((role) => (
            <div key={role} className="rounded-xl border border-line bg-bg">
              <div className="border-b border-line px-[18px] py-[10px] text-[13px] font-medium text-muted">
                {ROLE_LABEL[role]}
              </div>
              <SideNavView role={role} badges={NAV_BADGES[role]} pathname={NAV_CURRENT[role]} className="static" />
            </div>
          ))}
        </div>
      </Section>

      {/* ---------------- icons ---------------- */}
      <Section id="icons" title="Icons">
        <Panel>
          <PanelBody className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-3">
            {ICON_NAMES.map((name) => (
              <div key={name} className="flex flex-col items-center gap-1 text-[12px] text-muted">
                <span className="text-ink">
                  <Icon name={name} size={22} />
                </span>
                {name}
              </div>
            ))}
          </PanelBody>
        </Panel>
      </Section>

      {/* ---------------- compositions ---------------- */}
      <Section
        id="search-demo"
        title="Composition: search results"
        note="The buyer’s “Find a lab” screen. The filters and sort work on the demo data."
      >
        <div className="rounded-xl border border-dashed border-line p-[clamp(10px,2vw,20px)]">
          <SearchResultsDemo />
        </div>
      </Section>

      <Section
        id="booking-demo"
        title="Composition: booking detail"
        note="The buyer’s booking page. Pick a booking to see the next-action box for each status."
      >
        <div className="rounded-xl border border-dashed border-line p-[clamp(10px,2vw,20px)]">
          <BookingDetailDemo backHref="#booking-demo" />
        </div>
      </Section>
    </>
  );
}
