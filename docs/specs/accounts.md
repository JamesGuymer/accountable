# Spec: Signing in and people

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

## Signing in

- `AUTH-1` Nobody uses Accountable without signing in. Signed out, every address shows the sign-in screen, and the API gives nothing (`API-7`).
- `AUTH-2` The sign-in screen asks for an email and a password, with a Sign in button. It offers no way to sign up, to reset a password or to sign in without one.
- `AUTH-3` Signing in opens the page that was asked for, or the dashboard if none was.
- `AUTH-4` A wrong email or password reads "That email and password don't match", without saying which is wrong, and keeps the email that was typed. If the sign-in service can't be reached, the screen says so and the form can be sent again.
- `AUTH-5` Signing in lasts through a refresh and a restart of the browser, in all of its tabs, until Sign out. If the sign-in service can't be reached when a token needs renewing, loads and saves fail as they do when the server isn't answering, and the person stays signed in.
- `AUTH-6` Sign out, in the user menu, goes to the sign-in screen in every tab of that browser, even when the sign-in service can't be reached. The person's other browsers and devices stay signed in. The next person to sign in there sees their own name and initials.
- `AUTH-7` If a session ends while the app is open, the next load or save goes to the sign-in screen, which reads "You've been signed out. Sign in again to carry on." So does a session that the sign-in service refuses to renew, as soon as the app finds out. Choosing Sign out shows no such message, in any tab.
- `AUTH-8` People are added and removed in Supabase's dashboard, where sign-ups are turned off, so nobody can make an account for themselves. Someone removed there is signed out within the hour, when their token runs out (`DEC-11`).

## People

- `AUTH-9` A person is shown by their display name, which is `display_name` in their user metadata in Supabase. Without one, their email is shown instead.
- `AUTH-10` A person's initials are the first letters of the first and last words of their display name, in capitals: AR for "Alex Rivera" and P for "Priya". Without a display name, it's the first letter of their email.
- `AUTH-11` The local copy (`RUN-2`) has three made-up teammates in place of Supabase's people: Alex Rivera, Morgan Ellis and `casey@accountable.example`, who has no display name. Its sign-in screen lists them under the form, and choosing one signs in as them. They share a made-up password for signing in through the form, which `docs/STATUS.md` gives. The shared app never offers them (`ARCH-10`).

## The user menu

- `MENU-1` A round button with the person's initials, at the right of the top bar (`ALL-9`), opens the user menu.
- `MENU-2` The menu starts with the person's display name, with their email under it. Without a display name it shows only the email.
- `MENU-3` **Theme** offers Light, Dark and System, with the current one marked. Choosing one changes the whole app at once (`ALL-7`).
- `MENU-4` **Sign out** ends the session (`AUTH-6`).
- `MENU-5` The menu works with the keyboard. Escape or a click outside closes it.

## Who added and who changed

- `WHO-1` Every organization, contact, deal and activity records who added it and who last changed it. Whoever adds one is also the first to have changed it.
- `WHO-2` A record's page shows both in its details, as "Added by" and "Last changed by".
- `WHO-3` An activity shows who added it, after its date, in a timeline and in the dashboard's recent activity.
- `WHO-4` The sample data was added by nobody, and reads "Sample data" in place of a name. Once someone changes a sample record, its "Last changed by" shows them.
- `WHO-5` A change is an edit to the record itself. Moving a deal's card is a change to the deal, and marking a follow-up done, or not done again, is a change to its activity. A change that follows from another record isn't one: a contact who becomes a customer when their deal is won, or a link that's cleared when the linked record is deleted.
- `WHO-6` A name follows the person: if their display name changes, what they added and changed shows the new one (`DATA-12`). Someone removed from Supabase keeps their name on it.
- `WHO-7` A stage change in a timeline doesn't say who made it, and the tables don't show who added a row.
