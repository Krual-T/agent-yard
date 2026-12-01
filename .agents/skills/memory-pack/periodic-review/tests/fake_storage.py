"""In-memory versioned S3 for workflow tests; no real credentials or network."""
import io
from botocore.exceptions import ClientError
from botocore.response import StreamingBody


class FakeS3:
    def __init__(self):
        self.versions = {}
        self.current = {}
        self.reads = []

    def put_object(self, *, Bucket, Key, Body, **options):
        if options.get("IfNoneMatch") == "*" and Key in self.current:
            raise ClientError({"Error": {"Code": "PreconditionFailed"}}, "PutObject")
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

    def head_object(self, *, Bucket, Key, VersionId=None):
        version = VersionId or self.current.get(Key)
        if (Key, version) not in self.versions:
            raise ClientError({"Error": {"Code": "404"}}, "HeadObject")
        return {"ContentLength": len(self.versions[Key, version]), "VersionId": version}
