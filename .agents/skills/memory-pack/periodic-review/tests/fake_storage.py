"""In-memory versioned S3 for workflow tests; no real credentials or network."""
import io
from unittest.mock import patch

from botocore.exceptions import ClientError
from botocore.response import StreamingBody

import daily_storage


class FakeS3:
    def __init__(self):
        self.versions = {}
        self.current = {}
        self.reads = []

    def put_object(self, *, Bucket, Key, Body, **options):
        content = Body.read() if hasattr(Body, "read") else Body
        version = str(len(self.versions) + 1)
        self.seed(Key, content, version)
        return {"VersionId": version}

    def seed(self, key, content, version="fixture-version"):
        self.versions[key, version] = content
        self.current[key] = version

    def get_object(self, *, Bucket, Key, VersionId=None):
        self.reads.append((Key, VersionId))
        version = VersionId or self.current.get(Key)
        if (Key, version) not in self.versions:
            raise ClientError({"Error": {"Code": "NoSuchKey"}}, "GetObject")
        content = self.versions[Key, version]
        return {"Body": StreamingBody(io.BytesIO(content), len(content)),
                "ContentLength": len(content), "VersionId": version}

    def delete_object(self, *, Bucket, Key):
        self.current.pop(Key, None)

    def get_paginator(self, operation):
        assert operation == "list_objects_v2"
        return self

    def paginate(self, *, Bucket, Prefix, Delimiter=None):
        if Delimiter:
            prefixes = {Prefix + key[len(Prefix):].split("/", 1)[0] + "/"
                        for key in self.current if key.startswith(Prefix) and "/" in key[len(Prefix):]}
            yield {"CommonPrefixes": [{"Prefix": value} for value in sorted(prefixes)]}
        else:
            yield {"Contents": [{"Key": key, "Size": len(self.versions[key, version])}
                                for key, version in self.current.items() if key.startswith(Prefix)]}


def install_storage(test):
    storage = FakeS3()
    for mock in (patch.object(daily_storage, "storage_client", return_value=(storage, "lifekernel")),
                 patch.object(daily_storage, "_main_project", side_effect=lambda project: project)):
        mock.start()
        test.addCleanup(mock.stop)
    return storage
