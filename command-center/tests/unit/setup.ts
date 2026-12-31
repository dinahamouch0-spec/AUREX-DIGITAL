import 'fake-indexeddb/auto';
import { setClock, setTimezone } from '@/domain/dates';

setTimezone('Asia/Beirut');
setClock(() => new Date('2027-03-15T10:00:00Z'));
