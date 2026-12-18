import React from 'react';
import { Lozenge, Inline, Text, Tooltip } from '@forge/react';

export const VERDICT = {
  ready: { label: 'Ready to ship', appearance: 'success' },
  almost: { label: 'Almost ready', appearance: 'moved' },
  not_ready: { label: 'Not ready', appearance: 'removed' },
};
export const SEVERITY = { critical: 'removed', high: 'removed', medium: 'moved', low: 'default' };
export const ERRORS = {
  ISSUE_NOT_FOUND: 'That work item does not exist, or you cannot see it.',
  PERMISSION_DENIED: 'You do not have permission to see that work item.',
  JIRA_UNAVAILABLE: 'Jira did not answer. Try again in a moment.',
  RELEASE_NOT_FOUND: 'That project or version was not found.',
  REASON_REQUIRED: 'Give a reason, so the next person knows why the risk was accepted.',
  INVALID_INPUT: 'That input is not valid.',
};
export const errorText = (e) => ERRORS[e?.error] || (e?.detail ? String(e.detail).slice(0, 160) : `Something went wrong, ${e?.error || 'unknown error'}.`);
export const fieldValue = (e) => e?.target?.value ?? e?.value ?? (typeof e === 'string' ? e : '');

export function VerdictLozenge({ verdict }) {
  const v = VERDICT[verdict] || { label: verdict, appearance: 'default' };
  return <Lozenge appearance={v.appearance} isBold>{v.label}</Lozenge>;
}

/** The seven context signals, found or missing, with a mark on the ones the Teamwork Graph supplied. */
export function Signals({ signals }) {
  return (
    <Inline space="space.075" shouldWrap>
      {signals.map((s) => (
        <Tooltip key={s.key} content={s.found ? `${s.detail || 'Found'}${s.fromGraph ? ', from the Teamwork Graph' : ''}` : 'Not found'}>
          <Lozenge appearance={s.found ? (s.fromGraph ? 'new' : 'success') : 'default'}>{`${s.found ? '✓' : '○'} ${s.label}`}</Lozenge>
        </Tooltip>
      ))}
    </Inline>
  );
}

export function GraphNote({ brief }) {
  const n = brief.source.graphObjects;
  return (
    <Text size="small" color="color.text.subtlest">
      {n > 0
        ? `${brief.signalsFound} of ${brief.signals.length} context signals found. ${n} item${n === 1 ? '' : 's'} came from the Teamwork Graph, shown in purple.`
        : (brief.graphErrors || []).length > 0
          ? `${brief.signalsFound} of ${brief.signals.length} context signals found. The Teamwork Graph did not answer just now, so this brief rests on Jira data. Refresh to try again.`
          : `${brief.signalsFound} of ${brief.signals.length} context signals found. The Teamwork Graph has nothing linked to this work item yet, so this brief rests on Jira data.`}
    </Text>
  );
}
