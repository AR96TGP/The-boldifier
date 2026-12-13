import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { aiAvailable } from './claude';
import { useRoute } from './ui';
import { Collection } from './screens/Collection';
import { AddItem } from './screens/AddItem';
import { ItemView } from './screens/ItemView';
import { Scan } from './screens/Scan';
import { Settings } from './screens/Settings';

/** Shown only when this copy of the app cannot reach Claude's AI. */
const AiNotice = () => {
  const [ok, setOk] = useState(true);
  useEffect(() => {
    let live = true;
    aiAvailable().then((v) => live && setOk(v));
    return () => {
      live = false;
    };
  }, []);
  return ok ? null : (
    <div className="notice warn" style={{ margin: '12px 16px 0' }}>
      <Sparkles size={20} color="var(--brass)" aria-hidden="true" />
      <span>ИИ работает, когда приложение открыто по ссылке в Claude и вы вошли в свой аккаунт. Коллекцией можно пользоваться и без него.</span>
    </div>
  );
};

export const App = () => {
  const route = useRoute();
  const parts = route.split('/').filter(Boolean);

  let screen;
  if (parts[0] === 'add') screen = <AddItem key={route} />;
  else if (parts[0] === 'item' && parts[1]) screen = <ItemView key={route} id={parts[1]} edit={parts[2] === 'edit'} />;
  else if (parts[0] === 'scan') screen = <Scan />;
  else if (parts[0] === 'settings') screen = <Settings />;
  else screen = <Collection />;

  return (
    <div className="app">
      <AiNotice />
      {screen}
    </div>
  );
};
