---
title: "The clawREFORM installer docs now say Bash"
description: "One README line changed. The installer and release did not."
pubDate: "2026-12-16"
tags: ["engineering"]
---

The Linux and macOS install line in the clawREFORM README used to send the downloaded script to `sh`. [This commit](https://github.com/aegntic/clawreform/commit/09d47fff31ca8bc414e506a77ed41b6c29602e26) changes that last word to `bash`. The download URL and Windows instructions did not change.

The shell named after the pipe is the one reading the script. If the script expects Bash, a code block labelled Bash is not enough. The command itself needs to say it.

**Verified:** one README line changed. **Not verified:** a clean install, the bytes currently served by the installer URL, or whether the installed binary starts. The next check is to test the documented command on a clean machine and record the resulting version.
