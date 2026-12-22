import React, { useCallback, useEffect, useState } from 'react';
import ForgeReconciler, {
  Text, Heading, Stack, Inline, Box, Button, Spinner, SectionMessage, Link, Strong,
  Textfield, Select, DynamicTable, List, ListItem, Code, Lozenge, xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import { Chain, Circles, StartHere, VerdictLozenge, Signals, errorText, fieldValue } from './shared.jsx';

const card = xcss({ borderWidth: 'border.width', borderStyle: 'solid', borderColor: 'color.border', borderRadius: 'border.radius', padding: 'space.200' });
const narrow = xcss({ width: '280px' });
const ALL = { label: 'All unreleased versions', value: '' };

async function call(name, payload) {
  const result = await invoke(name, payload);
  if (result?.error) throw new Error(errorText(result));
  return result;
}

function ReleaseTable({ release }) {
  const head = { cells: ['Work item', 'Summary', 'Readiness', 'Verdict', 'Top gap'].map((content, i) => ({ key: `h${i}`, content })) };
  const rows = release.briefs.map((b) => ({
    key: b.issueKey,
    cells: [
      { key: 'k', content: <Link href={`/browse/${b.issueKey}`} openNewTab>{b.issueKey}</Link> },
      { key: 's', content: b.summary },
      { key: 'r', content: `${b.score}` },
      { key: 'v', content: <Inline space="space.050" shouldWrap><VerdictLozenge verdict={b.verdict} />{b.decisionCheck?.holds === false && <Lozenge appearance="removed">Ship decision broken</Lozenge>}</Inline> },
      { key: 'g', content: b.gaps.find((g) => !g.waiver)?.title || (b.waivedGaps ? `${b.waivedGaps} accepted risk${b.waivedGaps === 1 ? '' : 's'}` : 'None') },
    ],
  }));
  const s = release.summary;
  if (s.total === 0) {
    return <SectionMessage appearance="information" title="No work items in this release"><Text>Nothing in this project carries that fix version yet. Add a fix version to the work, or try the sample release below.</Text></SectionMessage>;
  }
  return (
    <Stack space="space.150">
      <Inline space="space.150" alignBlock="center">
        <Heading as="h2">{`${s.score}`}</Heading>
        <VerdictLozenge verdict={s.verdict} />
        <Text><Strong>{s.headline}</Strong></Text>
      </Inline>
      <Text color="color.text.subtle">{`${s.total} work items, ${s.ready} ready, ${s.almost} almost, ${s.notReady} not ready. ${s.openGaps} open gaps, ${s.waivedGaps} accepted risks. A release is as ready as its weakest work item.`}</Text>
      {release.truncated && <Text size="small" color="color.text.subtle">This release has more than 40 open work items. The oldest 40 were checked, so pick one fix version for a full answer.</Text>}
      {release.failed.length > 0 && <Text size="small" color="color.text.subtle">{`${release.failed.length} work items could not be read.`}</Text>}
      <StartHere plan={release.plan} />
      <Circles plan={release.plan} />
      <Chain plan={release.plan} />
      <Heading as="h4">Every work item, worst first</Heading>
      <DynamicTable head={head} rows={rows} emptyView="No work items carry this fix version yet." />
    </Stack>
  );
}

function Release({ projects, project, setProject, seeded }) {
  const [versions, setVersions] = useState([]);
  const [version, setVersion] = useState(ALL);
  const [state, setState] = useState({ loading: false, error: null, release: null });

  const run = useCallback(async (projectKey, versionName, issueKeys) => {
    setState({ loading: true, error: null, release: null });
    try {
      setState({ loading: false, error: null, release: await call('getReleaseReadiness', { projectKey, versionName, issueKeys }) });
    } catch (e) {
      setState({ loading: false, error: e.message, release: null });
    }
  }, []);

  useEffect(() => {
    if (!project) return;
    let live = true;
    setVersion(ALL);
    call('getVersions', { projectKey: project.value })
      .then((r) => live && setVersions(r.versions.map((v) => ({ label: v.name, value: v.name }))))
      .catch(() => live && setVersions([]));
    return () => { live = false; };
  }, [project]);

  // After seeding, show the sample release straight away so the first screen has an answer on it.
  useEffect(() => {
    if (seeded) run(seeded.projectKey, null, seeded.keys);
  }, [seeded, run]);

  return (
    <Box xcss={card}>
      <Stack space="space.150">
        <Heading as="h3">Release readiness</Heading>
        <Text>Pick a project and a fix version to see whether the whole release is ready, and the one thing to fix first.</Text>
        <Inline space="space.100" alignBlock="end" shouldWrap>
          <Box xcss={narrow}><Select inputId="project" placeholder="Project" options={projects} value={project} onChange={setProject} /></Box>
          <Box xcss={narrow}><Select inputId="version" placeholder="Fix version" options={[ALL, ...versions]} value={version} onChange={setVersion} isDisabled={!project} /></Box>
          <Button appearance="primary" isDisabled={!project} isLoading={state.loading} onClick={() => run(project.value, version?.value || '')}>Check release</Button>
        </Inline>
        {state.error && <SectionMessage appearance="error"><Text>{state.error}</Text></SectionMessage>}
        {state.release && <ReleaseTable release={state.release} />}
      </Stack>
    </Box>
  );
}

function Sample({ project, seeded, setSeeded }) {
  const [state, setState] = useState({ loading: false, error: null });
  const seed = async () => {
    setState({ loading: true, error: null });
    try {
      setSeeded(await call('seedSample', { projectKey: project.value }));
      setState({ loading: false, error: null });
    } catch (e) {
      setState({ loading: false, error: e.message });
    }
  };
  return (
    <Box xcss={card}>
      <Stack space="space.150">
        <Heading as="h3">New here? Try a sample release</Heading>
        <Text>One click creates five work items in the project picked above. A rollout blocked by a fix nobody owns, a hidden blocker one step further out that holds up three of the five, an open question and no linked goal. Running it twice never creates duplicates.</Text>
        <Inline><Button isDisabled={!project} isLoading={state.loading} onClick={seed}>{project ? `Create the sample release in ${project.value}` : 'Pick a project first'}</Button></Inline>
        {state.error && <SectionMessage appearance="error"><Text>{state.error}</Text></SectionMessage>}
        {seeded && (
          <SectionMessage appearance="success" title={seeded.created ? 'Sample release created' : 'The sample release is already here'}>
            <Text>Open <Link href={`/browse/${seeded.mainKey}`} openNewTab>{seeded.mainKey}</Link>, then open Context Readiness in the details on the right of the work item to see its brief.</Text>
          </SectionMessage>
        )}
      </Stack>
    </Box>
  );
}

function Sources() {
  const [key, setKey] = useState('');
  const [state, setState] = useState({ loading: false, error: null, result: null });
  const run = async () => {
    setState({ loading: true, error: null, result: null });
    try {
      setState({ loading: false, error: null, result: await call('checkSources', { issueKey: key }) });
    } catch (e) {
      setState({ loading: false, error: e.message, result: null });
    }
  };
  const r = state.result;
  return (
    <Box xcss={card}>
      <Stack space="space.150">
        <Heading as="h3">Check the context sources</Heading>
        <Text>See what Jira and the Teamwork Graph return for one work item. Use it to confirm the graph scopes are granted on this site.</Text>
        <Inline space="space.100" alignBlock="end">
          <Box xcss={narrow}><Textfield name="issueKey" placeholder="Work item key, for example PROJ-123" value={key} onChange={(e) => setKey(fieldValue(e))} /></Box>
          <Button isDisabled={!key.trim()} isLoading={state.loading} onClick={run}>Check sources</Button>
        </Inline>
        {state.error && <SectionMessage appearance="error"><Text>{state.error}</Text></SectionMessage>}
        {r && (
          <Stack space="space.100">
            <Signals signals={r.signals} />
            <Text>{`${r.issueKey} scores ${r.score}. ${r.objectsFound} context items found, ${r.graphObjects} of them from the Teamwork Graph, in ${r.durationMs} ms.`}</Text>
            {r.graphObjects === 0 && r.notes.length > 0 && <Text color="color.text.subtle">The Teamwork Graph returned errors for this work item, listed below. Messages that ask to retry are temporary on Atlassian's side, so check again in a minute.</Text>}
            {r.graphObjects === 0 && r.notes.length === 0 && <Text color="color.text.subtle">The graph returned nothing for this work item. Either nothing is linked to it yet, or an organization admin still has to grant the graph scopes under Atlassian Administration, Connected apps.</Text>}
            {r.notes.length > 0 && <Text size="small" color="color.text.subtle">{`Source notes, ${r.notes.join(' | ').slice(0, 400)}`}</Text>}
          </Stack>
        )}
      </Stack>
    </Box>
  );
}

function Surfaces({ mcpEndpoint }) {
  return (
    <Box xcss={card}>
      <Stack space="space.150">
        <Heading as="h3">One brief, three places</Heading>
        <List type="unordered">
          <ListItem><Text><Strong>In Jira.</Strong> Open any work item. Context Readiness sits in the details on the right and shows the verdict before you open it.</Text></ListItem>
          <ListItem><Text><Strong>In Rovo.</Strong> Pick the Context Readiness agent in Rovo Chat, then ask whether a release is ready to ship, or what to fix first.</Text></ListItem>
          <ListItem><Text><Strong>Over Atlassian MCP.</Strong> An admin turns the tools on under Atlassian Administration, Apps, Sites, this site, Connected apps, Context Readiness. Then any MCP client connects to {mcpEndpoint ? <Code>{mcpEndpoint}</Code> : 'the Atlassian MCP endpoint of this app'}.</Text></ListItem>
        </List>
      </Stack>
    </Box>
  );
}

const App = () => {
  const [projects, setProjects] = useState(null);
  const [project, setProject] = useState(null);
  const [seeded, setSeeded] = useState(null);
  const [error, setError] = useState(null);
  const [mcpEndpoint, setMcpEndpoint] = useState(null);

  useEffect(() => {
    call('getProjects')
      .then((r) => {
        setMcpEndpoint(r.mcpEndpoint);
        const options = r.projects.map((p) => ({ label: `${p.name} (${p.key})`, value: p.key }));
        setProjects(options);
        if (options.length === 1) setProject(options[0]);
      })
      .catch((e) => { setProjects([]); setError(e.message); });
  }, []);

  if (!projects) return <Inline space="space.100" alignBlock="center"><Spinner size="small" /><Text>Loading your projects</Text></Inline>;
  return (
    <Stack space="space.300">
      <Text color="color.text.subtle">Is it really ready to ship? One answer from the goals, people, dependencies and conversations around the work.</Text>
      {error && <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>}
      {projects.length === 0 && !error && <SectionMessage appearance="information" title="No projects yet"><Text>Create a Jira project first, then come back here.</Text></SectionMessage>}
      <Release projects={projects} project={project} setProject={setProject} seeded={seeded} />
      <Sample project={project} seeded={seeded} setSeeded={setSeeded} />
      <Sources />
      <Surfaces mcpEndpoint={mcpEndpoint} />
    </Stack>
  );
};

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
