from fastapi import HTTPException


class FormatError(HTTPException):
    def __init__(self, status, code, message):
        super().__init__(status, detail={"code": code, "message": message})
