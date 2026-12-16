import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Text, CodeBlock } from '@forge/react';
import { invoke } from '@forge/bridge';

const App = () => {
  const [data, setData] = useState(null);
  useEffect(() => {
    invoke('spikeGraph').then(setData).catch((e) => setData({ error: String(e) }));
  }, []);
  return (
    <>
      <Text>Context Compass spike</Text>
      <CodeBlock language="json" text={data ? JSON.stringify(data, null, 2) : 'Loading...'} />
    </>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
