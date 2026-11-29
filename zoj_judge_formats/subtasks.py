from typing import Annotated
from pydantic import BaseModel, ConfigDict, Field, StrictInt, field_validator
from .errors import FormatError


class Subtask(BaseModel):
    model_config = ConfigDict(extra="forbid")
    subtask_id: str = Field(pattern=r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$")
    name: str = Field(min_length=1, max_length=120)
    points: StrictInt = Field(ge=1, le=100)
    testcase_orders: list[Annotated[StrictInt, Field(ge=1, le=1_000_000)]] = Field(min_length=1, max_length=10000)

    @field_validator("testcase_orders")
    @classmethod
    def unique_orders(cls, value):
        if len(value) != len(set(value)):
            raise ValueError("서브태스크에 같은 테스트 번호를 중복 지정할 수 없습니다.")
        return sorted(value)


def invalid(message):
    raise FormatError(422, "subtasks_invalid", message)


def normalize_subtasks(values, orders=None):
    if not isinstance(values, list) or len(values) > 100:
        invalid("서브태스크는 최대 100개까지 지정할 수 있습니다.")
    try:
        result = [Subtask.model_validate(item).model_dump() for item in values]
    except ValueError as error:
        invalid(str(error))
    if not result:
        return []
    if len({item["subtask_id"] for item in result}) != len(result):
        invalid("서브태스크 ID는 서로 달라야 합니다.")
    if sum(item["points"] for item in result) != 100:
        invalid("서브태스크 배점 합계는 정확히 100점이어야 합니다.")
    if orders is not None:
        known = set(orders)
        referenced = {order for item in result for order in item["testcase_orders"]}
        if known != referenced:
            invalid("모든 채점 테스트를 서브태스크에 포함하고, 존재하는 테스트 번호만 지정하세요.")
    return result
