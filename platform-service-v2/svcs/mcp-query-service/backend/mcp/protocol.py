"""
Model Context Protocol (MCP) Implementation
Based on Anthropic's MCP specification
"""
from typing import Dict, Any, List, Optional, Union
from enum import Enum
from pydantic import BaseModel, Field
import logging

logger = logging.getLogger(__name__)


class MCPRole(str, Enum):
    """MCP message roles"""
    CLIENT = "client"
    SERVER = "server"


class MCPMethod(str, Enum):
    """MCP protocol methods"""
    INITIALIZE = "initialize"
    LIST_RESOURCES = "resources/list"
    READ_RESOURCE = "resources/read"
    LIST_TOOLS = "tools/list"
    CALL_TOOL = "tools/call"
    LIST_PROMPTS = "prompts/list"
    GET_PROMPT = "prompts/get"
    COMPLETE = "sampling/complete"


class MCPCapabilities(BaseModel):
    """Server capabilities"""
    resources: Optional[Dict[str, Any]] = Field(default_factory=dict)
    tools: Optional[Dict[str, Any]] = Field(default_factory=dict)
    prompts: Optional[Dict[str, Any]] = Field(default_factory=dict)
    sampling: Optional[Dict[str, Any]] = None


class MCPImplementation(BaseModel):
    """Implementation details"""
    name: str
    version: str


class MCPServerInfo(BaseModel):
    """Server information"""
    name: str
    version: str


class MCPRequest(BaseModel):
    """JSON-RPC 2.0 request"""
    jsonrpc: str = "2.0"
    id: Union[str, int, None] = None
    method: str
    params: Optional[Dict[str, Any]] = None


class MCPResponse(BaseModel):
    """JSON-RPC 2.0 response"""
    jsonrpc: str = "2.0"
    id: Union[str, int, None]
    result: Optional[Dict[str, Any]] = None
    error: Optional[Dict[str, Any]] = None


class MCPError(Exception):
    """MCP protocol error"""
    def __init__(self, code: int, message: str, data: Any = None):
        self.code = code
        self.message = message
        self.data = data
        super().__init__(message)


class MCPErrorCode(int, Enum):
    """MCP error codes (JSON-RPC 2.0 compatible)"""
    PARSE_ERROR = -32700
    INVALID_REQUEST = -32600
    METHOD_NOT_FOUND = -32601
    INVALID_PARAMS = -32602
    INTERNAL_ERROR = -32603


class MCPResource(BaseModel):
    """MCP Resource representation"""
    uri: str
    name: str
    description: Optional[str] = None
    mimeType: Optional[str] = None


class MCPTool(BaseModel):
    """MCP Tool representation"""
    name: str
    description: str
    inputSchema: Dict[str, Any]  # JSON Schema for parameters


class MCPPrompt(BaseModel):
    """MCP Prompt template"""
    name: str
    description: str
    arguments: Optional[List[Dict[str, Any]]] = None


class MCPProtocolHandler:
    """Base MCP protocol handler"""
    
    def __init__(self, server_name: str, server_version: str):
        self.server_name = server_name
        self.server_version = server_version
        self.capabilities = MCPCapabilities(
            resources={"listChanged": True},
            tools={"listChanged": True},
            prompts={"listChanged": True}
        )
        self.initialized = False
    
    async def handle_request(self, request: MCPRequest) -> MCPResponse:
        """Handle incoming MCP request"""
        try:
            method = request.method
            params = request.params or {}
            
            # Route to appropriate handler
            if method == MCPMethod.INITIALIZE:
                result = await self.handle_initialize(params)
            elif method == MCPMethod.LIST_RESOURCES:
                result = await self.handle_list_resources(params)
            elif method == MCPMethod.READ_RESOURCE:
                result = await self.handle_read_resource(params)
            elif method == MCPMethod.LIST_TOOLS:
                result = await self.handle_list_tools(params)
            elif method == MCPMethod.CALL_TOOL:
                result = await self.handle_call_tool(params)
            elif method == MCPMethod.LIST_PROMPTS:
                result = await self.handle_list_prompts(params)
            elif method == MCPMethod.GET_PROMPT:
                result = await self.handle_get_prompt(params)
            else:
                raise MCPError(
                    MCPErrorCode.METHOD_NOT_FOUND,
                    f"Method not found: {method}"
                )
            
            return MCPResponse(
                id=request.id,
                result=result
            )
        
        except MCPError as e:
            return MCPResponse(
                id=request.id,
                error={
                    "code": e.code,
                    "message": e.message,
                    "data": e.data
                }
            )
        except Exception as e:
            logger.error(f"MCP request error: {e}", exc_info=True)
            return MCPResponse(
                id=request.id,
                error={
                    "code": MCPErrorCode.INTERNAL_ERROR,
                    "message": f"Internal error: {str(e)}"
                }
            )
    
    async def handle_initialize(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle initialize request"""
        protocol_version = params.get("protocolVersion", "0.1.0")
        client_info = params.get("clientInfo", {})
        
        logger.info(f"MCP initialization from client: {client_info.get('name', 'unknown')}")
        
        self.initialized = True
        
        return {
            "protocolVersion": protocol_version,
            "capabilities": self.capabilities.model_dump(),
            "serverInfo": {
                "name": self.server_name,
                "version": self.server_version
            }
        }
    
    async def handle_list_resources(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle resources/list - override in subclass"""
        return {"resources": []}
    
    async def handle_read_resource(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle resources/read - override in subclass"""
        uri = params.get("uri")
        if not uri:
            raise MCPError(MCPErrorCode.INVALID_PARAMS, "Missing uri parameter")
        return {"contents": []}
    
    async def handle_list_tools(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle tools/list - override in subclass"""
        return {"tools": []}
    
    async def handle_call_tool(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle tools/call - override in subclass"""
        name = params.get("name")
        if not name:
            raise MCPError(MCPErrorCode.INVALID_PARAMS, "Missing name parameter")
        return {"content": []}
    
    async def handle_list_prompts(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle prompts/list - override in subclass"""
        return {"prompts": []}
    
    async def handle_get_prompt(self, params: Dict[str, Any]) -> Dict[str, Any]:
        """Handle prompts/get - override in subclass"""
        name = params.get("name")
        if not name:
            raise MCPError(MCPErrorCode.INVALID_PARAMS, "Missing name parameter")
        return {"messages": []}
