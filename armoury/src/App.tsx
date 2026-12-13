import { KeyRound } from 'lucide-react';
import { getApiKey } from './db';
import { useRoute } from './ui';
import { Collection } from './screens/Collection';
import { AddItem } from './screens/AddItem';
import { ItemView } from './screens/ItemView';
import { Scan } from './screens/Scan';
import { Settings } from './screens/Settings';

const KeyNotice = () =>
  getApiKey() ? null : (
    <a href="#/settings" className="notice warn" style={{ margin: '12px 16px 0', textDecoration: 'none', color: 'inherit' }}>
      <KeyRound size={20} color="var(--brass)" aria-hidden="true" />
      <span>Чтобы ИИ заработал, добавьте ключ в настройках. Это бесплатно и занимает пару минут.</span>
    </a>
  );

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
      {parts[0] !== 'settings' && <KeyNotice />}
      {screen}
    </div>
  );
};
