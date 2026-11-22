from typing import Annotated

from fastapi import Depends

from app.agent.tools import AgentTools
from app.modules.deadlines.dependencies import DeadlineServiceDep
from app.modules.payments.dependencies import PaymentServiceDep
from app.modules.rates.dependencies import RateServiceDep
from app.modules.vendors.dependencies import VendorServiceDep


def get_agent_tools(
    vendors: VendorServiceDep,
    rates: RateServiceDep,
    payments: PaymentServiceDep,
    deadlines: DeadlineServiceDep,
) -> AgentTools:
    return AgentTools(vendors, rates, payments, deadlines)


AgentToolsDep = Annotated[AgentTools, Depends(get_agent_tools)]
