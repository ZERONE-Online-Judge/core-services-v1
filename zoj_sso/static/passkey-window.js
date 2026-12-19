import { requestOptions } from './shared.js?v=20261202-profile-photo';

if (window.top === window && window.opener && window.opener.location.origin === location.origin) {
  window.zojRequestPasskey = options => navigator.credentials.get({ publicKey: requestOptions(options) });
}
