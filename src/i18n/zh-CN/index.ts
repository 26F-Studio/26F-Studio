import type enUS from '../en-US';
import account from './account';
import site from './site';

// Typed against the English messages so a missing key fails the type check.
const zhCN: typeof enUS = {
  account,
  site,
};

export default zhCN;
