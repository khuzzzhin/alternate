# Agent instructions

## Do not change code unless the request asks for a change

Do not modify code or run any command that changes files in the repository unless the user is asking for a change.
A request does not need an imperative verb: if it implies a change, make it.
If the user is only asking a question, explain what you would change and why, but do not apply it.

## Keep comments local to the code they annotate

A comment should describe what the annotated code does. Do not explain why a caller needs
it or what domain rules depend on it. For example, an assertion helper should say "Ensures
the collection has a current schema", not explain that resources cannot be created without
one.
