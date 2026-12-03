// What this copy of the app is allowed to do. The Artifact build swaps in host.artifact.js.
export const HOST = {
  location: true,    // may ask the device where it is
  deviceLinks: true, // tel: links and the system share sheet work
  ownPage: true,     // may use the Back button and keep an offline copy
};
