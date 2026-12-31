// Where the accounts and the saved games are kept: your own Firebase project.
// Both values are on Firebase, Project settings, General, Your apps. They are not secret, because every player's
// browser needs them. What protects the games is the password and the rules in firestore.rules.
// While they are empty, the game has no sign-in and works as before.
window.CLOUDKEY = window.CLOUDKEY || {
  key: '',      // apiKey
  project: '',  // projectId
};
