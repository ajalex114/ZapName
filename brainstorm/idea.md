# ZapName

## Idea
The idea is to give the user an ability to type in a hotkey and expand it to a predefined text. This will be implemented as a Google Chrome and Microsoft Edge extension. The extension should be supported on any platform that supports Google Chrome extension.

## Thought
There are 2 aspects to it.
1. Storage of the map
2. Add hotkey
3. Applying the hotkey

### Storage
In phase 1, use only local storage.
The information is stored in the local machine.

## Add hotkey
The user should be able to add hotkey in 3 different manners.
1. Go to the html page for the extension which has a UI element listing all the hotkeys
2. Go to the extension UI which shows up on clicking the extension button.
   1. It shows a UI where the user is presented with 2 text boxes separated by a colon
   2. The text boxes have a greyed out text present, which has the content "hotkey" and "expanded text"
   3. It should also have a button "Save", which will add the hotkey to the database.
3. The user selects a text in the web page and then hits a keyboard shortcut
   1. This should open the extension UI with the text prefilled in the "expanded text" text box and the focus in the "hotkey" textbox.

## Where all should the hotkey be applied
The hotkey should be applied in
1. Any text fields the user is entering data into (except password text fields)
2. Address bar

## Accessibility
There should be option for the user to add a keyboard shortcut to
1. Activate the extension
2. Add hotkey on selecting a text

## Metrics
Metrics should be captured for the following
1. Extension activated
2. hotkey added from the page
3. hotkey added from the extension UI
4. hotkey added by hitting the keyboard shortcut
5. hotkey applied in address bar
6. hotkey applied in text field

## Logging
Logging should be enabled to capture:
1. Exceptions