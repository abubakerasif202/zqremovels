import type { Metadata } from 'next';
import contract from '../../.generated/business-contract.json';
import { callOutHours, formatMoney } from '../../../../site-src/data/pricing-math.mjs';
import { estimateLocalMove, maxEstimateMinutes, packages } from '../../lib/moving-estimate';

export const metadata: Metadata = {
  title: 'Adelaide moving prices and estimate',
  description: 'Compare GST-inclusive moving rates, minimum package charges and the one-hour call-out fee.',
  alternates: { canonical: '/removalists-adelaide-prices/' },
};

export default async function PricesPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const { package: selectedPackage, minutes } = query;
  const submitted = selectedPackage !== undefined || minutes !== undefined;
  const estimate = estimateLocalMove(selectedPackage, minutes);
  const selected = packages.find(({ key }) => key === selectedPackage)?.key;
  const enteredMinutes = typeof minutes === 'string' && /^[0-9]{1,4}$/.test(minutes) ? minutes : '';

  return (
    <>
      <p className="eyebrow">Hourly moving packages</p>
      <h1>Adelaide moving prices</h1>
      <p>{contract.movingPolicy}</p>
      <div className="scroll-table" role="region" tabIndex={0} aria-label="Moving rates and minimums">
        <table>
          <caption>Standard moving rates and minimum charges</caption>
          <thead>
            <tr>
              <th scope="col">Package</th>
              <th scope="col">30 min <span>inc GST (ex GST)</span></th>
              <th scope="col">Hourly <span>inc GST</span></th>
              <th scope="col">Minimum <span>inc GST</span></th>
            </tr>
          </thead>
          <tbody>
            {packages.map((item) => (
              <tr key={item.key}>
                <th scope="row">{item.label}</th>
                <td>{formatMoney(item.halfHour.inc)} <span>({formatMoney(item.halfHour.ex)})</span></td>
                <td>{formatMoney(item.hourly.inc)}</td>
                <td>{formatMoney(item.minimum.inc)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>Small truck: {contract.packages.small.crew}. Clearance and individually assessed jobs are excluded.</p>

      <section id="estimate" className="estimator" aria-labelledby="estimate-title">
        <h2 id="estimate-title">Estimate an hourly move</h2>
        <p>Indicative only. The estimate rounds to the nearest half hour. The written quote confirms actual part-increment treatment.</p>
        {submitted && !estimate && (
          <p className="error" role="alert">Choose a valid package and enter whole moving minutes from 1 to {maxEstimateMinutes}.</p>
        )}
        <form method="get" action="/removalists-adelaide-prices/#estimate">
          <label htmlFor="package">Moving package</label>
          <select id="package" name="package" required defaultValue={selected ?? ''}>
            <option value="" disabled>Choose a package</option>
            {packages.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
          </select>
          <label htmlFor="minutes">Estimated moving time (minutes)</label>
          <small id="minutes-help">Enter 1–{maxEstimateMinutes} minutes, excluding the call-out.</small>
          <input id="minutes" name="minutes" type="number" inputMode="numeric" required
            min={1} max={maxEstimateMinutes} step={1} defaultValue={enteredMinutes} aria-describedby="minutes-help" />
          <button className="button" type="submit">Calculate estimate</button>
        </form>
        {estimate && (
          <div className="result" aria-label="Moving estimate">
            <h3>{formatMoney(estimate.total.inc)} including GST</h3>
            <dl>
              <div><dt>Estimated time on site</dt><dd>{enteredMinutes} min</dd></div>
              <div><dt>Estimated billable moving time</dt><dd>{estimate.billedHours} hr · {formatMoney(estimate.moving.inc)}</dd></div>
              <div><dt>Call-out</dt><dd>{callOutHours} hr · {formatMoney(estimate.callOut.inc)}</dd></div>
              <div><dt>GST included</dt><dd>{formatMoney(estimate.total.gst)}</dd></div>
            </dl>
          </div>
        )}
      </section>
    </>
  );
}
