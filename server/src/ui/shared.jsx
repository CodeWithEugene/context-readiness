import React from 'react';
import { Box, Heading, Inline, Link, Lozenge, SectionMessage, Stack, Strong, Text, Tooltip, xcss } from '@forge/react';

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
  const n = brief.evidence.filter((e) => e.fromGraph).length;
  return (
    <Text size="small" color="color.text.subtlest">
      {n > 0
        ? `${brief.signalsFound} of ${brief.signals.length} context signals found. ${n} of ${brief.evidence.length} evidence items came from the Teamwork Graph, shown in purple.`
        : (brief.graphErrors || []).length > 0
          ? `${brief.signalsFound} of ${brief.signals.length} context signals found. The Teamwork Graph did not answer just now, so this brief rests on Jira data. Refresh to try again.`
          : `${brief.signalsFound} of ${brief.signals.length} context signals found. The Teamwork Graph has nothing linked to this work item yet, so this brief rests on Jira data.`}
    </Text>
  );
}

const start = xcss({ backgroundColor: 'color.background.information', borderRadius: 'border.radius', padding: 'space.200' });
const step = xcss({ borderWidth: 'border.width', borderStyle: 'solid', borderColor: 'color.border', borderRadius: 'border.radius', padding: 'space.150', width: '210px' });
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const Owner = ({ name }) => (name ? <Text size="small" color="color.text.subtle">{name}</Text> : <Lozenge appearance="moved">No owner</Lozenge>);

/** The one work item to finish first, with the reason it comes first. */
export function StartHere({ plan }) {
  const f = plan.firstMove;
  if (!f) return null;
  const many = plan.targets > 1;
  return (
    <Box xcss={start}>
      <Stack space="space.100">
        <Heading as="h4">Start here</Heading>
        <Text><Link href={`/browse/${f.key}`} openNewTab>{f.key}</Link> <Strong>{f.summary}</Strong></Text>
        <Inline space="space.075" alignBlock="center" shouldWrap>
          <Lozenge appearance="removed" isBold>{many ? `Holds up ${f.holds.length} of ${count(plan.targets, 'work item', 'work items')}` : `${count(plan.steps.length - 1, 'step', 'steps')} away`}</Lozenge>
          {many && f.outside && <Lozenge appearance="moved">Not in this release</Lozenge>}
          {f.fromGraph && <Lozenge appearance="new">Teamwork Graph</Lozenge>}
          <Owner name={f.assignee} />
        </Inline>
        <Text size="small" color="color.text.subtle">{`${f.holds.join(', ')} cannot ship while this is open.`}</Text>
      </Stack>
    </Box>
  );
}

/** Work that waits on itself has no first move, so it is said plainly. */
export function Circles({ plan }) {
  return plan.cycles.map((circle) => (
    <SectionMessage key={circle.join()} appearance="error" title="These work items wait on each other">
      <Text>{circle.map((key, i) => <React.Fragment key={key}>{i > 0 ? ', ' : ''}<Link href={`/browse/${key}`} openNewTab>{key}</Link></React.Fragment>)}</Text>
      <Text>None of them can finish first. Remove one of the links between them.</Text>
    </SectionMessage>
  ));
}

/** The chain of blockers in the order it clears. Everything in one step can go in parallel. */
export function Chain({ plan }) {
  if (plan.steps.length === 0) return null;
  return (
    <Stack space="space.100">
      <Heading as="h4">Blocker chain</Heading>
      <Inline space="space.100" shouldWrap>
        {plan.steps.map((s) => (
          <Box key={s.step} xcss={step}>
            <Stack space="space.100">
              <Text size="small" color="color.text.subtle">{s.step === 1 ? 'First' : `Then, step ${s.step}`}</Text>
              {s.items.map((i) => (
                <Stack key={i.key} space="space.025">
                  <Text><Link href={`/browse/${i.key}`} openNewTab>{i.key}</Link> {i.summary}</Text>
                  <Inline space="space.075" alignBlock="center" shouldWrap>
                    {!i.assignee && <Owner />}
                    <Text size="small" color="color.text.subtle">{[i.assignee, i.waitsOn.length > 0 && `waits on ${i.waitsOn.join(', ')}`].filter(Boolean).join(', ')}</Text>
                  </Inline>
                </Stack>
              ))}
            </Stack>
          </Box>
        ))}
      </Inline>
      {plan.truncated && <Text size="small" color="color.text.subtle">The chain goes on. It is followed four steps out and thirty work items wide.</Text>}
    </Stack>
  );
}
