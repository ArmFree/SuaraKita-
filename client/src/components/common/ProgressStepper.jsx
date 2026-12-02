import { SquarePen, ShieldCheck, Users, Check } from 'lucide-react';
import './ProgressStepper.css';

const OFFICIAL_STEPS = [
  { key: 'Diajukan', label: 'Diajukan', Icon: SquarePen },
  { key: 'Diverifikasi', label: 'Diverifikasi', Icon: ShieldCheck },
  { key: 'Diproses', label: 'Diproses', Icon: Users },
  { key: 'Selesai', label: 'Selesai', Icon: Check },
];

const STATUS_INDEX = {
  Diajukan: 0,
  Diverifikasi: 1,
  Diproses: 2,
  Selesai: 3,
};

export default function ProgressStepper({ currentStatus, stepDates = {} }) {
  const activeIdx =
    currentStatus in STATUS_INDEX ? STATUS_INDEX[currentStatus] : 0;

  return (
    <div className="sk-stepper" aria-label="Progres Status Laporan">
      {OFFICIAL_STEPS.map((step, idx) => {
        const isCompleted =
          currentStatus === 'Selesai' ? idx <= activeIdx : idx < activeIdx;
        const isActive = currentStatus !== 'Selesai' && idx === activeIdx;
        const stateClass = isCompleted
          ? 'is-done'
          : isActive
            ? 'is-active'
            : 'is-upcoming';

        const IconComponent = isCompleted ? Check : step.Icon;
        const connectorDone = idx < activeIdx;

        return (
          <div key={step.key} className="sk-stepper-item">
            {idx < OFFICIAL_STEPS.length - 1 && (
              <div
                className={`sk-stepper-line ${
                  connectorDone ? 'is-done' : 'is-upcoming'
                }`}
                aria-hidden="true"
              />
            )}

            <div className={`sk-stepper-circle ${stateClass}`}>
              <IconComponent size={20} />
            </div>

            <div className="sk-stepper-text">
              <strong className="sk-stepper-label">{step.label}</strong>
              {stepDates[step.key] && (
                <span className="sk-stepper-date">{stepDates[step.key]}</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
