# alternate

A backend service for structured content.

Content is organized into a hierarchy: a **project** contains **collections**, each
collection defines the shape of its entries and stores **resources**, and resources can
own **objects** — files kept in S3-compatible storage. Resources can reference each
other.

The service exposes an HTTP API for managing this content, with authentication and
role-based access control.
