import { AppShell } from '@x10/shared/runtime';
import { Callout, PageHeader, Section, Table, TableWrap, Td, Th, Tr } from '@x10/shared/ui';

import {
  BIAS_RUN,
  MATERIAL_FLOOR,
  MATERIAL_PCT,
  TIMING_BAND,
  TIMING_HORIZON_MONTHS,
} from '../domain/config';

export function AboutPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-8 p-4 sm:p-6">
        <PageHeader title="About Tally Sticks" />

        <Section title="What it does">
          <p className="text-sm leading-relaxed text-fg">
            Tally Sticks is a budget variance post-mortem where each cost centre’s difference from plan
            is decomposed exactly into price, pure volume, and mix. Material variances require written
            explanations, timing differences are separated from permanent shifts, and reforecast accuracy
            and bias are tracked over time.
          </p>
        </Section>

        <Section title="Rules and thresholds">
          <TableWrap>
            <Table>
              <thead>
                <Tr>
                  <Th>Rule</Th>
                  <Th>Threshold</Th>
                  <Th>Formula</Th>
                </Tr>
              </thead>
              <tbody>
                <Tr>
                  <Td className="font-medium">Price & volume</Td>
                  <Td className="font-mono">Exact identity</Td>
                  <Td>Price = (Pa − Pp) × Qa; Volume = (Qa − Qp) × Pp; sum equals actual − budget.</Td>
                </Tr>
                <Tr>
                  <Td className="font-medium">Materiality</Td>
                  <Td className="font-mono">
                    {Math.round(MATERIAL_PCT * 100)}% or ${MATERIAL_FLOOR.toLocaleString('en-US')}
                  </Td>
                  <Td>Material centre-months without a VarianceNote are flagged unexplained.</Td>
                </Tr>
                <Tr>
                  <Td className="font-medium">Forecast bias</Td>
                  <Td className="font-mono">{BIAS_RUN} consecutive months</Td>
                  <Td>Positive bias run flags padding; negative run flags optimism.</Td>
                </Tr>
                <Tr>
                  <Td className="font-medium">Timing vs permanent</Td>
                  <Td className="font-mono">
                    ±{Math.round(TIMING_BAND * 100)}% within {TIMING_HORIZON_MONTHS}m
                  </Td>
                  <Td>Cumulative variance returning within 2% of cumulative budget is timing.</Td>
                </Tr>
              </tbody>
            </Table>
          </TableWrap>
        </Section>

        <Callout tone="neutral" title="Process support">
          Supports management accounting and FP&amp;A variance review; not audited financial reporting
          or statutory accounting advice.
        </Callout>
      </div>
    </AppShell>
  );
}
