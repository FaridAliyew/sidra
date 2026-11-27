// Generated from seller-api.sidra.gold/v3/api-docs snapshot 2026-11-18. Run scripts/generate-seller-workspace-contracts.mjs.
import type { Schema } from './validation'
export const workspaceSchemas: Record<string, Schema> = {
  "AttachShippingRequest": {
    "required": [
      "carrierName"
    ],
    "type": "object",
    "properties": {
      "carrierName": {
        "maxLength": 80,
        "minLength": 2,
        "type": "string"
      },
      "trackingNumber": {
        "maxLength": 80,
        "minLength": 4,
        "type": "string"
      }
    }
  },
  "BranchRequest": {
    "required": [
      "address",
      "branchCode",
      "commercialActivity",
      "name",
      "path"
    ],
    "type": "object",
    "properties": {
      "branchCode": {
        "type": "string"
      },
      "name": {
        "type": "string"
      },
      "address": {
        "type": "string"
      },
      "commercialActivity": {
        "type": "string",
        "enum": [
          "GOLD",
          "JEWELRY",
          "RETAIL",
          "MIXED"
        ]
      },
      "path": {
        "type": "string",
        "enum": [
          "GOLD",
          "JEWELRY",
          "RETAIL"
        ]
      },
      "ktbsRegistrationNumber": {
        "type": "string"
      },
      "preciousMetalLicense": {
        "type": "string"
      }
    }
  },
  "BranchResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "branchCode": {
        "type": "string"
      },
      "name": {
        "type": "string"
      },
      "address": {
        "type": "string"
      },
      "commercialActivity": {
        "type": "string",
        "enum": [
          "GOLD",
          "JEWELRY",
          "RETAIL",
          "MIXED"
        ]
      },
      "path": {
        "type": "string",
        "enum": [
          "GOLD",
          "JEWELRY",
          "RETAIL"
        ]
      },
      "ktbsSatisfied": {
        "type": "boolean"
      },
      "active": {
        "type": "boolean"
      }
    }
  },
  "CatalogProductResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "title": {
        "type": "string"
      },
      "description": {
        "type": "string"
      },
      "taxCategory": {
        "type": "string",
        "enum": [
          "GENERAL",
          "JEWELRY",
          "JEWELRY_TRADE",
          "GOLD"
        ]
      },
      "complianceStatus": {
        "type": "string",
        "enum": [
          "ACTIVE",
          "PENDING_REVIEW",
          "HOLD",
          "RECALL",
          "CORRECTIVE_ACTION",
          "CLEARED"
        ]
      },
      "buyerVisible": {
        "type": "boolean"
      },
      "jurisdiction": {
        "type": "string",
        "enum": [
          "AZERBAIJAN",
          "TURKEY",
          "FOREIGN"
        ]
      },
      "taxId": {
        "type": "string"
      },
      "mersis": {
        "type": "string"
      },
      "ktbsRegistrationNumber": {
        "type": "string"
      },
      "skus": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/SkuResponse"
        }
      }
    }
  },
  "Certificate": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "certificateType": {
        "type": "string"
      },
      "certificateNumber": {
        "type": "string"
      },
      "issuer": {
        "type": "string"
      },
      "contentSha256": {
        "type": "string"
      },
      "documentReference": {
        "type": "string"
      }
    }
  },
  "CertificateEvidenceRequest": {
    "required": [
      "certificateNumber",
      "certificateType",
      "contentSha256",
      "issuer"
    ],
    "type": "object",
    "properties": {
      "certificateType": {
        "type": "string"
      },
      "certificateNumber": {
        "type": "string"
      },
      "issuer": {
        "type": "string"
      },
      "contentSha256": {
        "type": "string"
      },
      "documentReference": {
        "type": "string"
      }
    }
  },
  "ChangeSellerStaffRoleRequest": {
    "required": [
      "role"
    ],
    "type": "object",
    "properties": {
      "role": {
        "type": "string",
        "enum": [
          "OWNER",
          "CATALOG",
          "ORDERS",
          "FINANCE",
          "VIEWER"
        ]
      }
    }
  },
  "ComplianceEvidenceRequest": {
    "required": [
      "contentSha256",
      "evidenceType",
      "issuer"
    ],
    "type": "object",
    "properties": {
      "evidenceType": {
        "type": "string",
        "enum": [
          "MANUFACTURER_DECLARATION",
          "IMPORTER_DECLARATION",
          "RESPONSIBLE_OPERATOR",
          "CONFORMITY"
        ]
      },
      "documentReference": {
        "type": "string"
      },
      "contentSha256": {
        "type": "string"
      },
      "issuer": {
        "type": "string"
      }
    }
  },
  "CreateListingRequest": {
    "required": [
      "description",
      "name",
      "originalPrice"
    ],
    "type": "object",
    "properties": {
      "name": {
        "type": "string"
      },
      "description": {
        "type": "string"
      },
      "originalPrice": {
        "type": "number"
      },
      "subCategoryId": {
        "type": "integer",
        "format": "int64"
      },
      "categoryId": {
        "type": "integer",
        "format": "int64"
      },
      "brand": {
        "type": "string"
      },
      "gender": {
        "type": "string",
        "enum": [
          "MALE",
          "FEMALE",
          "UNISEX"
        ]
      },
      "jewellery": {
        "type": "boolean"
      },
      "jewelleryAttributes": {
        "$ref": "#/components/schemas/JewelleryAttributeRequest"
      }
    }
  },
  "DocumentEvidenceRequest": {
    "required": [
      "documentType",
      "storageRef"
    ],
    "type": "object",
    "properties": {
      "documentType": {
        "type": "string",
        "enum": [
          "TRADE_REGISTRY",
          "TAX_CERTIFICATE",
          "REPRESENTATIVE_ID",
          "AUTHORIZATION"
        ]
      },
      "storageRef": {
        "type": "string"
      },
      "contentHash": {
        "type": "string"
      }
    }
  },
  "DocumentEvidenceResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "documentType": {
        "type": "string",
        "enum": [
          "TRADE_REGISTRY",
          "TAX_CERTIFICATE",
          "REPRESENTATIVE_ID",
          "AUTHORIZATION"
        ]
      },
      "version": {
        "type": "integer",
        "format": "int32"
      },
      "storageRef": {
        "type": "string"
      },
      "contentHash": {
        "type": "string"
      },
      "current": {
        "type": "boolean"
      },
      "superseded": {
        "type": "boolean"
      }
    }
  },
  "Evidence": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "evidenceType": {
        "type": "string",
        "enum": [
          "MANUFACTURER_DECLARATION",
          "IMPORTER_DECLARATION",
          "RESPONSIBLE_OPERATOR",
          "CONFORMITY"
        ]
      },
      "version": {
        "type": "integer",
        "format": "int32"
      },
      "previousVersion": {
        "type": "integer",
        "format": "int32"
      },
      "issuer": {
        "type": "string"
      },
      "contentSha256": {
        "type": "string"
      },
      "documentReference": {
        "type": "string"
      }
    }
  },
  "ExchangeFulfilmentRequest": {
    "required": [
      "correlationId",
      "target"
    ],
    "type": "object",
    "properties": {
      "target": {
        "type": "string",
        "enum": [
          "RESERVED",
          "PICKED",
          "PACKED",
          "SHIPPED"
        ]
      },
      "correlationId": {
        "maxLength": 80,
        "minLength": 8,
        "type": "string"
      }
    }
  },
  "ExchangeFulfilmentResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "returnCaseId": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "sellerOrderId": {
        "type": "integer",
        "format": "int64"
      },
      "originalSkuId": {
        "type": "integer",
        "format": "int64"
      },
      "replacementSkuId": {
        "type": "integer",
        "format": "int64"
      },
      "quantity": {
        "type": "integer",
        "format": "int32"
      },
      "currency": {
        "type": "string"
      },
      "originalUnitPrice": {
        "type": "number"
      },
      "replacementUnitPrice": {
        "type": "number"
      },
      "originalGross": {
        "type": "number"
      },
      "replacementGross": {
        "type": "number"
      },
      "priceDifference": {
        "type": "number"
      },
      "settlementKind": {
        "type": "string",
        "enum": [
          "NONE",
          "REFUND",
          "ADDITIONAL_PAYMENT"
        ]
      },
      "settlementAmount": {
        "type": "number"
      },
      "settlementKey": {
        "type": "string"
      },
      "reservationKey": {
        "type": "string"
      },
      "idempotencyKey": {
        "type": "string"
      },
      "fulfilmentState": {
        "type": "string",
        "enum": [
          "RESERVED",
          "PICKED",
          "PACKED",
          "SHIPPED"
        ]
      },
      "correlationId": {
        "type": "string"
      }
    }
  },
  "FulfillmentCarrierServiceRequest": {
    "required": [
      "carrierService"
    ],
    "type": "object",
    "properties": {
      "carrierService": {
        "maxLength": 80,
        "minLength": 2,
        "type": "string"
      }
    }
  },
  "FulfillmentDocumentResponse": {
    "type": "object",
    "properties": {
      "sellerOrderId": {
        "type": "integer",
        "format": "int64"
      },
      "documentType": {
        "type": "string"
      },
      "contentType": {
        "type": "string"
      },
      "content": {
        "type": "string"
      }
    }
  },
  "FulfillmentEvidenceRequest": {
    "required": [
      "kind",
      "reference"
    ],
    "type": "object",
    "properties": {
      "kind": {
        "type": "string",
        "enum": [
          "COVERAGE",
          "INVOICE",
          "PICKUP"
        ]
      },
      "reference": {
        "maxLength": 200,
        "minLength": 4,
        "type": "string"
      }
    }
  },
  "FulfillmentEvidenceResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "sellerOrderId": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "kind": {
        "type": "string",
        "enum": [
          "COVERAGE",
          "INVOICE",
          "PICKUP"
        ]
      },
      "reference": {
        "type": "string"
      },
      "verificationStatus": {
        "type": "string",
        "enum": [
          "RECORDED",
          "VERIFIED",
          "REJECTED"
        ]
      },
      "verifiedAt": {
        "type": "string",
        "format": "date-time"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "FulfillmentPackageRequest": {
    "required": [
      "heightMm",
      "lengthMm",
      "packageCount",
      "weightGrams",
      "widthMm"
    ],
    "type": "object",
    "properties": {
      "packageCount": {
        "maximum": 500,
        "minimum": 1,
        "type": "integer",
        "format": "int32"
      },
      "weightGrams": {
        "maximum": 1000000,
        "minimum": 1,
        "type": "integer",
        "format": "int32"
      },
      "lengthMm": {
        "maximum": 100000,
        "minimum": 1,
        "type": "integer",
        "format": "int32"
      },
      "widthMm": {
        "maximum": 100000,
        "minimum": 1,
        "type": "integer",
        "format": "int32"
      },
      "heightMm": {
        "maximum": 100000,
        "minimum": 1,
        "type": "integer",
        "format": "int32"
      }
    }
  },
  "FulfillmentResponse": {
    "type": "object",
    "properties": {
      "sellerOrderId": {
        "type": "integer",
        "format": "int64"
      },
      "buyerOrderId": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "status": {
        "type": "string",
        "enum": [
          "RESERVED",
          "PROCESSING",
          "SHIPPED",
          "DELIVERED",
          "REFUNDED"
        ]
      },
      "currency": {
        "type": "string"
      },
      "grossAmount": {
        "type": "number"
      },
      "carrierName": {
        "type": "string"
      },
      "trackingNumber": {
        "type": "string"
      },
      "shippedAt": {
        "type": "string",
        "format": "date-time"
      },
      "items": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/SellerOrderItemResponse"
        }
      }
    }
  },
  "FulfillmentSealRequest": {
    "required": [
      "declaredValue",
      "sealNumber"
    ],
    "type": "object",
    "properties": {
      "sealNumber": {
        "maxLength": 80,
        "minLength": 2,
        "type": "string"
      },
      "declaredValue": {
        "minimum": 0.01,
        "exclusiveMinimum": false,
        "type": "number"
      }
    }
  },
  "FulfillmentWorkflowResponse": {
    "type": "object",
    "properties": {
      "sellerOrderId": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "pickedAt": {
        "type": "string",
        "format": "date-time"
      },
      "packedAt": {
        "type": "string",
        "format": "date-time"
      },
      "packageCount": {
        "type": "integer",
        "format": "int32"
      },
      "weightGrams": {
        "type": "integer",
        "format": "int32"
      },
      "lengthMm": {
        "type": "integer",
        "format": "int32"
      },
      "widthMm": {
        "type": "integer",
        "format": "int32"
      },
      "heightMm": {
        "type": "integer",
        "format": "int32"
      },
      "sealNumber": {
        "type": "string"
      },
      "declaredValue": {
        "type": "number"
      },
      "declaredCurrency": {
        "type": "string"
      },
      "carrierService": {
        "type": "string"
      },
      "carrierName": {
        "type": "string"
      },
      "trackingNumber": {
        "type": "string"
      },
      "evidence": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/FulfillmentEvidenceResponse"
        }
      },
      "missingRequiredGates": {
        "type": "array",
        "items": {
          "type": "string"
        }
      }
    }
  },
  "InviteSellerStaffRequest": {
    "required": [
      "email",
      "role"
    ],
    "type": "object",
    "properties": {
      "email": {
        "type": "string"
      },
      "role": {
        "type": "string",
        "enum": [
          "OWNER",
          "CATALOG",
          "ORDERS",
          "FINANCE",
          "VIEWER"
        ]
      },
      "organizationSellerId": {
        "type": "integer",
        "format": "int64"
      }
    }
  },
  "IpComplaintDecisionResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "complaintId": {
        "type": "integer",
        "format": "int64"
      },
      "listingId": {
        "type": "integer",
        "format": "int64"
      },
      "decision": {
        "type": "string",
        "enum": [
          "RESTORE",
          "REJECT",
          "DISMISS"
        ]
      },
      "reason": {
        "type": "string"
      },
      "decidedByAdminId": {
        "type": "integer",
        "format": "int64"
      },
      "decidedByRole": {
        "type": "string",
        "enum": [
          "SELLER",
          "ADMIN",
          "SYSTEM"
        ]
      },
      "evidenceRef": {
        "type": "string"
      },
      "evidenceSha256": {
        "type": "string"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "IpComplaintEvidenceRequest": {
    "required": [
      "contentSha256",
      "fileName",
      "fileRef",
      "sizeBytes"
    ],
    "type": "object",
    "properties": {
      "fileRef": {
        "type": "string"
      },
      "fileName": {
        "type": "string"
      },
      "contentType": {
        "type": "string"
      },
      "contentSha256": {
        "type": "string"
      },
      "sizeBytes": {
        "type": "integer",
        "format": "int64"
      }
    }
  },
  "IpComplaintEvidenceResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "complaintId": {
        "type": "integer",
        "format": "int64"
      },
      "actorRole": {
        "type": "string",
        "enum": [
          "SELLER",
          "ADMIN",
          "SYSTEM"
        ]
      },
      "actorId": {
        "type": "integer",
        "format": "int64"
      },
      "stage": {
        "type": "string",
        "enum": [
          "INTAKE",
          "REVIEW",
          "RESTRICTION",
          "OBJECTION",
          "DECISION"
        ]
      },
      "fileRef": {
        "type": "string"
      },
      "fileName": {
        "type": "string"
      },
      "contentType": {
        "type": "string"
      },
      "contentSha256": {
        "type": "string"
      },
      "sizeBytes": {
        "type": "integer",
        "format": "int64"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "IpComplaintNoticeResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "complaintId": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "listingId": {
        "type": "integer",
        "format": "int64"
      },
      "noticeChannel": {
        "type": "string",
        "enum": [
          "EMAIL",
          "IN_APP",
          "REGISTERED_MAIL"
        ]
      },
      "title": {
        "type": "string"
      },
      "bodyText": {
        "type": "string"
      },
      "deliveredAt": {
        "type": "string",
        "format": "date-time"
      },
      "deliveryEvidenceRef": {
        "type": "string"
      },
      "deliveryEvidenceSha256": {
        "type": "string"
      },
      "createdByAdminId": {
        "type": "integer",
        "format": "int64"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "IpComplaintObjectionRequest": {
    "required": [
      "objection"
    ],
    "type": "object",
    "properties": {
      "objection": {
        "type": "string"
      },
      "correlationId": {
        "type": "string"
      },
      "evidence": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/IpComplaintEvidenceRequest"
        }
      }
    }
  },
  "IpComplaintResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "listingId": {
        "type": "integer",
        "format": "int64"
      },
      "caseNumber": {
        "type": "string"
      },
      "complaintType": {
        "type": "string",
        "enum": [
          "TRADEMARK",
          "COPYRIGHT",
          "PATENT",
          "DESIGN",
          "COUNTERFEIT",
          "OTHER"
        ]
      },
      "status": {
        "type": "string",
        "enum": [
          "INTAKE",
          "UNDER_REVIEW",
          "RESTRICTED",
          "OBJECTION_SUBMITTED",
          "RESTORED",
          "REJECTED",
          "DISMISSED"
        ]
      },
      "assertedRight": {
        "type": "string"
      },
      "description": {
        "type": "string"
      },
      "complainantName": {
        "type": "string"
      },
      "complainantEmail": {
        "type": "string"
      },
      "listingUrl": {
        "type": "string"
      },
      "createdByAdminId": {
        "type": "integer",
        "format": "int64"
      },
      "correlationId": {
        "type": "string"
      },
      "listingRestrictedFromBuyers": {
        "type": "boolean"
      },
      "decision": {
        "type": "string",
        "enum": [
          "RESTORE",
          "REJECT",
          "DISMISS"
        ]
      },
      "decidedByAdminId": {
        "type": "integer",
        "format": "int64"
      },
      "decidedByRole": {
        "type": "string",
        "enum": [
          "SELLER",
          "ADMIN",
          "SYSTEM"
        ]
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      },
      "updatedAt": {
        "type": "string",
        "format": "date-time"
      },
      "sla": {
        "$ref": "#/components/schemas/IpComplaintSlaResponse"
      },
      "notice": {
        "$ref": "#/components/schemas/IpComplaintNoticeResponse"
      },
      "authorizedDecision": {
        "$ref": "#/components/schemas/IpComplaintDecisionResponse"
      },
      "evidence": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/IpComplaintEvidenceResponse"
        }
      },
      "timeline": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/IpComplaintTimelineEventResponse"
        }
      }
    }
  },
  "IpComplaintSlaResponse": {
    "type": "object",
    "properties": {
      "intakeAt": {
        "type": "string",
        "format": "date-time"
      },
      "reviewDueAt": {
        "type": "string",
        "format": "date-time"
      },
      "reviewStartedAt": {
        "type": "string",
        "format": "date-time"
      },
      "reviewCompletedAt": {
        "type": "string",
        "format": "date-time"
      },
      "timeToReviewMs": {
        "type": "integer",
        "format": "int64"
      },
      "reviewSlaBreached": {
        "type": "boolean"
      },
      "restrictedAt": {
        "type": "string",
        "format": "date-time"
      },
      "timeToRestrictionMs": {
        "type": "integer",
        "format": "int64"
      },
      "noticeIssuedAt": {
        "type": "string",
        "format": "date-time"
      },
      "noticeDeliveredAt": {
        "type": "string",
        "format": "date-time"
      },
      "timeToNoticeMs": {
        "type": "integer",
        "format": "int64"
      },
      "objectionDueAt": {
        "type": "string",
        "format": "date-time"
      },
      "objectionSubmittedAt": {
        "type": "string",
        "format": "date-time"
      },
      "timeToObjectionMs": {
        "type": "integer",
        "format": "int64"
      },
      "objectionSlaBreached": {
        "type": "boolean"
      },
      "decisionDueAt": {
        "type": "string",
        "format": "date-time"
      },
      "decisionAt": {
        "type": "string",
        "format": "date-time"
      },
      "timeToDecisionMs": {
        "type": "integer",
        "format": "int64"
      },
      "decisionSlaBreached": {
        "type": "boolean"
      }
    }
  },
  "IpComplaintTimelineEventResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "eventType": {
        "type": "string",
        "enum": [
          "INTAKE_RECORDED",
          "REVIEW_STARTED",
          "NOTICE_ISSUED",
          "NOTICE_DELIVERED",
          "LISTING_RESTRICTED",
          "OBJECTION_SUBMITTED",
          "EVIDENCE_ADDED",
          "RESTORED",
          "REJECTED",
          "DISMISSED",
          "SLA_MEASURED"
        ]
      },
      "actorId": {
        "type": "integer",
        "format": "int64"
      },
      "actorRole": {
        "type": "string",
        "enum": [
          "SELLER",
          "ADMIN",
          "SYSTEM"
        ]
      },
      "noticeId": {
        "type": "integer",
        "format": "int64"
      },
      "evidenceId": {
        "type": "integer",
        "format": "int64"
      },
      "decisionId": {
        "type": "integer",
        "format": "int64"
      },
      "note": {
        "type": "string"
      },
      "correlationId": {
        "type": "string"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "Jewellery": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "metal": {
        "type": "string",
        "enum": [
          "GOLD",
          "SILVER",
          "PLATINUM",
          "PALLADIUM",
          "OTHER"
        ]
      },
      "karat": {
        "type": "string"
      },
      "weightGrams": {
        "type": "number"
      },
      "gemstone": {
        "type": "string"
      },
      "hallmark": {
        "type": "string"
      }
    }
  },
  "JewelleryAttributeRequest": {
    "required": [
      "hallmark",
      "metal",
      "weightGrams"
    ],
    "type": "object",
    "properties": {
      "metal": {
        "type": "string",
        "enum": [
          "GOLD",
          "SILVER",
          "PLATINUM",
          "PALLADIUM",
          "OTHER"
        ]
      },
      "karat": {
        "type": "string"
      },
      "weightGrams": {
        "type": "number"
      },
      "gemstone": {
        "type": "string"
      },
      "hallmark": {
        "type": "string"
      }
    }
  },
  "LedgerEntryResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "lineNumber": {
        "type": "integer",
        "format": "int32"
      },
      "accountCode": {
        "type": "string",
        "enum": [
          "BUYER_CLEARING",
          "CASH",
          "SELLER_PAYABLE",
          "PAYOUT_IN_TRANSIT",
          "PLATFORM_COMMISSION",
          "COMMERCIAL_TAX",
          "WITHHOLDING_TAX",
          "ADJUSTMENT",
          "PAYMENT_FEE",
          "SHIPPING_ADJUSTMENT",
          "FUNDS_HOLD"
        ]
      },
      "side": {
        "type": "string",
        "enum": [
          "DEBIT",
          "CREDIT"
        ]
      },
      "amount": {
        "type": "number"
      }
    }
  },
  "LedgerJournalResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "journalType": {
        "type": "string",
        "enum": [
          "SALE",
          "REFUND",
          "ADJUSTMENT",
          "PAYOUT_HOLD",
          "PAYOUT_SETTLEMENT",
          "PAYOUT_REVERSAL",
          "PAYMENT_FEE",
          "SHIPPING_ADJUSTMENT",
          "FUNDS_HOLD",
          "FUNDS_RELEASE"
        ]
      },
      "idempotencyKey": {
        "type": "string"
      },
      "reference": {
        "type": "string"
      },
      "taxCategory": {
        "type": "string",
        "enum": [
          "GENERAL",
          "JEWELRY",
          "JEWELRY_TRADE",
          "GOLD"
        ]
      },
      "currency": {
        "type": "string"
      },
      "totalAmount": {
        "type": "number"
      },
      "postedAt": {
        "type": "string",
        "format": "date-time"
      },
      "entries": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/LedgerEntryResponse"
        }
      }
    }
  },
  "LegalEntityRequest": {
    "required": [
      "legalName",
      "registeredAddress",
      "representativeName",
      "tradeName"
    ],
    "type": "object",
    "properties": {
      "legalName": {
        "type": "string"
      },
      "tradeName": {
        "type": "string"
      },
      "voen": {
        "type": "string"
      },
      "mersis": {
        "type": "string"
      },
      "registeredAddress": {
        "type": "string"
      },
      "representativeName": {
        "type": "string"
      },
      "representativeFin": {
        "type": "string"
      },
      "jurisdiction": {
        "type": "string",
        "enum": [
          "AZERBAIJAN",
          "TURKEY",
          "FOREIGN"
        ]
      },
      "organizationType": {
        "type": "string",
        "enum": [
          "STORE",
          "DEALER",
          "BRAND",
          "MANUFACTURER"
        ]
      },
      "countryCode": {
        "type": "string"
      },
      "vkn": {
        "type": "string"
      },
      "kepAddress": {
        "type": "string"
      },
      "verifiedEmail": {
        "type": "string"
      },
      "verifiedPhone": {
        "type": "string"
      },
      "localRegistrationId": {
        "type": "string"
      },
      "localTaxId": {
        "type": "string"
      }
    }
  },
  "LegalEntityResponse": {
    "type": "object",
    "properties": {
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "legalName": {
        "type": "string"
      },
      "tradeName": {
        "type": "string"
      },
      "voen": {
        "type": "string"
      },
      "mersis": {
        "type": "string"
      },
      "registeredAddress": {
        "type": "string"
      },
      "representativeName": {
        "type": "string"
      },
      "representativeFin": {
        "type": "string"
      },
      "valid": {
        "type": "boolean"
      },
      "failureReason": {
        "type": "string"
      },
      "documents": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/DocumentEvidenceResponse"
        }
      },
      "jurisdiction": {
        "type": "string",
        "enum": [
          "AZERBAIJAN",
          "TURKEY",
          "FOREIGN"
        ]
      },
      "accountStatus": {
        "type": "string",
        "enum": [
          "DRAFT",
          "SUBMITTED",
          "ACTIVE",
          "SUSPENDED"
        ]
      },
      "verificationStatus": {
        "type": "string",
        "enum": [
          "DRAFT",
          "SUBMITTED",
          "APPROVED",
          "ACTION_REQUIRED",
          "REJECTED"
        ]
      },
      "organizationType": {
        "type": "string",
        "enum": [
          "STORE",
          "DEALER",
          "BRAND",
          "MANUFACTURER"
        ]
      },
      "countryCode": {
        "type": "string"
      },
      "vkn": {
        "type": "string"
      },
      "kepAddress": {
        "type": "string"
      },
      "verifiedEmail": {
        "type": "string"
      },
      "verifiedPhone": {
        "type": "string"
      },
      "emailVerified": {
        "type": "boolean"
      },
      "phoneVerified": {
        "type": "boolean"
      },
      "localRegistrationId": {
        "type": "string"
      },
      "localTaxId": {
        "type": "string"
      }
    }
  },
  "ListingMediaRequest": {
    "required": [
      "mediaReference",
      "mediaType"
    ],
    "type": "object",
    "properties": {
      "variantId": {
        "type": "integer",
        "format": "int64"
      },
      "mediaReference": {
        "type": "string"
      },
      "mediaType": {
        "type": "string",
        "enum": [
          "IMAGE",
          "VIDEO"
        ]
      },
      "sortOrder": {
        "minimum": 0,
        "type": "integer",
        "format": "int32"
      }
    }
  },
  "ListingSkuRequest": {
    "required": [
      "skuCode",
      "stockOnHand",
      "unitPrice"
    ],
    "type": "object",
    "properties": {
      "variantId": {
        "type": "integer",
        "format": "int64"
      },
      "skuCode": {
        "type": "string"
      },
      "color": {
        "type": "string"
      },
      "sizeLabel": {
        "type": "string"
      },
      "stockOnHand": {
        "maximum": 1000000,
        "minimum": 0,
        "type": "integer",
        "format": "int32"
      },
      "unitPrice": {
        "type": "number"
      }
    }
  },
  "ListingVariantRequest": {
    "required": [
      "name"
    ],
    "type": "object",
    "properties": {
      "name": {
        "type": "string"
      },
      "color": {
        "type": "string"
      },
      "sizeLabel": {
        "type": "string"
      }
    }
  },
  "ManualPayoutRequest": {
    "required": [
      "amount",
      "idempotencyKey"
    ],
    "type": "object",
    "properties": {
      "amount": {
        "type": "number"
      },
      "idempotencyKey": {
        "maxLength": 80,
        "minLength": 0,
        "type": "string"
      }
    }
  },
  "Media": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "productId": {
        "type": "integer",
        "format": "int64"
      },
      "variantId": {
        "type": "integer",
        "format": "int64"
      },
      "mediaReference": {
        "type": "string"
      },
      "mediaType": {
        "type": "string",
        "enum": [
          "IMAGE",
          "VIDEO"
        ]
      },
      "sortOrder": {
        "type": "integer",
        "format": "int32"
      }
    }
  },
  "OnboardingDraftRequest": {
    "required": [
      "step"
    ],
    "type": "object",
    "properties": {
      "step": {
        "type": "string",
        "enum": [
          "ACCOUNT",
          "PROFILE",
          "LEGAL_ENTITY",
          "BRANCH",
          "REVIEW"
        ]
      },
      "note": {
        "maxLength": 1000,
        "minLength": 0,
        "type": "string"
      }
    }
  },
  "OnboardingProgressResponse": {
    "type": "object",
    "properties": {
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "status": {
        "type": "string",
        "enum": [
          "DRAFT",
          "IN_PROGRESS",
          "SUBMITTED",
          "ACTION_REQUIRED",
          "APPROVED",
          "REJECTED"
        ]
      },
      "currentStep": {
        "type": "string",
        "enum": [
          "ACCOUNT",
          "PROFILE",
          "LEGAL_ENTITY",
          "BRANCH",
          "REVIEW"
        ]
      },
      "progressPercent": {
        "type": "integer",
        "format": "int32"
      },
      "draftNote": {
        "type": "string"
      },
      "submittedAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "OpenExchangeRequest": {
    "required": [
      "correlationId",
      "idempotencyKey",
      "replacementSkuId",
      "settlePriceDifference"
    ],
    "type": "object",
    "properties": {
      "replacementSkuId": {
        "type": "integer",
        "format": "int64"
      },
      "settlePriceDifference": {
        "type": "boolean"
      },
      "idempotencyKey": {
        "maxLength": 80,
        "minLength": 8,
        "type": "string"
      },
      "correlationId": {
        "maxLength": 80,
        "minLength": 8,
        "type": "string"
      }
    }
  },
  "Operator": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string"
      },
      "address": {
        "type": "string"
      },
      "contact": {
        "type": "string"
      }
    }
  },
  "PayoutDestinationRequest": {
    "required": [
      "accountHolder",
      "bankName",
      "iban"
    ],
    "type": "object",
    "properties": {
      "bankName": {
        "type": "string"
      },
      "iban": {
        "type": "string"
      },
      "accountHolder": {
        "type": "string"
      },
      "rail": {
        "type": "string",
        "enum": [
          "MERCHANT_BANK_TRANSFER",
          "PAYRIFF_WALLET"
        ]
      }
    }
  },
  "PayoutDestinationResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "bankName": {
        "type": "string"
      },
      "maskedIban": {
        "type": "string"
      },
      "accountHolder": {
        "type": "string"
      },
      "rail": {
        "type": "string",
        "enum": [
          "MERCHANT_BANK_TRANSFER",
          "PAYRIFF_WALLET"
        ]
      },
      "status": {
        "type": "string",
        "enum": [
          "PENDING_VERIFICATION",
          "VERIFIED",
          "REVOKED"
        ]
      },
      "verifiedAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "PayoutResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "batchId": {
        "type": "integer",
        "format": "int64"
      },
      "mode": {
        "type": "string",
        "enum": [
          "AUTOMATED",
          "MANUAL"
        ]
      },
      "status": {
        "type": "string",
        "enum": [
          "PENDING",
          "PROCESSING",
          "COMPLETED",
          "FAILED",
          "BLOCKED",
          "OVERDUE"
        ]
      },
      "amount": {
        "type": "number"
      },
      "currency": {
        "type": "string"
      },
      "idempotencyKey": {
        "type": "string"
      },
      "failureReason": {
        "type": "string"
      },
      "pspProvider": {
        "type": "string"
      },
      "pspReference": {
        "type": "string"
      },
      "pspVerifiedStatus": {
        "type": "string"
      }
    }
  },
  "PrivacyAccessRequestCreate": {
    "required": [
      "requestType"
    ],
    "type": "object",
    "properties": {
      "requestType": {
        "type": "string",
        "enum": [
          "ACCESS",
          "DELETION"
        ]
      },
      "requestNote": {
        "maxLength": 2000,
        "minLength": 0,
        "type": "string"
      },
      "correlationId": {
        "maxLength": 80,
        "minLength": 0,
        "type": "string"
      }
    }
  },
  "PrivacyAccessRequestResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "requestType": {
        "type": "string",
        "enum": [
          "ACCESS",
          "DELETION"
        ]
      },
      "status": {
        "type": "string",
        "enum": [
          "OPEN",
          "FULFILLED",
          "CONFLICT",
          "REJECTED"
        ]
      },
      "conflictResolution": {
        "type": "string",
        "enum": [
          "NONE",
          "FULFILL_ALL",
          "RETAIN_LEGAL_HOLD",
          "PARTIAL_DELETE",
          "REJECT_DELETION"
        ]
      },
      "requestNote": {
        "type": "string"
      },
      "snapshotText": {
        "type": "string"
      },
      "retainedCategories": {
        "type": "array",
        "items": {
          "type": "string"
        }
      },
      "erasedCategories": {
        "type": "array",
        "items": {
          "type": "string"
        }
      },
      "correlationId": {
        "type": "string"
      },
      "createdByActorId": {
        "type": "integer",
        "format": "int64"
      },
      "fulfilledByAdminId": {
        "type": "integer",
        "format": "int64"
      },
      "fulfilledAt": {
        "type": "string",
        "format": "date-time"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "ProductComplianceRequest": {
    "required": [
      "jurisdiction"
    ],
    "type": "object",
    "properties": {
      "jurisdiction": {
        "type": "string",
        "enum": [
          "AZERBAIJAN",
          "TURKEY",
          "FOREIGN"
        ]
      },
      "manufacturerOutsideMarket": {
        "type": "boolean"
      },
      "manufacturerName": {
        "type": "string"
      },
      "manufacturerAddress": {
        "type": "string"
      },
      "manufacturerContact": {
        "type": "string"
      },
      "importerName": {
        "type": "string"
      },
      "importerAddress": {
        "type": "string"
      },
      "importerContact": {
        "type": "string"
      },
      "responsibleOperatorName": {
        "type": "string"
      },
      "responsibleOperatorAddress": {
        "type": "string"
      },
      "responsibleOperatorContact": {
        "type": "string"
      },
      "traceabilityReference": {
        "type": "string"
      },
      "warnings": {
        "type": "string"
      },
      "conformityMarks": {
        "type": "string"
      }
    }
  },
  "ProductComplianceResponse": {
    "type": "object",
    "properties": {
      "productId": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "jurisdiction": {
        "type": "string",
        "enum": [
          "AZERBAIJAN",
          "TURKEY",
          "FOREIGN"
        ]
      },
      "productPolicy": {
        "type": "string",
        "enum": [
          "JEWELLERY",
          "GENERAL_GOODS"
        ]
      },
      "manufacturerOutsideMarket": {
        "type": "boolean"
      },
      "manufacturer": {
        "$ref": "#/components/schemas/Operator"
      },
      "importer": {
        "$ref": "#/components/schemas/Operator"
      },
      "responsibleOperator": {
        "$ref": "#/components/schemas/Operator"
      },
      "traceabilityReference": {
        "type": "string"
      },
      "warnings": {
        "type": "string"
      },
      "conformityMarks": {
        "type": "string"
      },
      "profileVersion": {
        "type": "integer",
        "format": "int32"
      },
      "evidence": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/Evidence"
        }
      }
    }
  },
  "PublicLegalDisclosure": {
    "type": "object",
    "properties": {
      "legalName": {
        "type": "string"
      },
      "tradeName": {
        "type": "string"
      },
      "voen": {
        "type": "string"
      },
      "mersis": {
        "type": "string"
      },
      "registeredCity": {
        "type": "string"
      }
    }
  },
  "RecoveryMessageResponse": {
    "type": "object",
    "properties": {
      "message": {
        "type": "string"
      }
    }
  },
  "ReturnCaseEventResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "returnCaseId": {
        "type": "integer",
        "format": "int64"
      },
      "action": {
        "type": "string",
        "enum": [
          "OPEN",
          "APPROVE",
          "REJECT",
          "REQUEST_MORE_INFO",
          "ROUTE",
          "RECEIVE",
          "INSPECT",
          "REFUND",
          "EXCHANGE"
        ]
      },
      "previousState": {
        "type": "string",
        "enum": [
          "REQUESTED",
          "MORE_INFO_REQUESTED",
          "APPROVED",
          "REJECTED",
          "ROUTED",
          "RECEIVED",
          "INSPECTED",
          "REFUND_DECIDED",
          "EXCHANGE_DECIDED"
        ]
      },
      "nextState": {
        "type": "string",
        "enum": [
          "REQUESTED",
          "MORE_INFO_REQUESTED",
          "APPROVED",
          "REJECTED",
          "ROUTED",
          "RECEIVED",
          "INSPECTED",
          "REFUND_DECIDED",
          "EXCHANGE_DECIDED"
        ]
      },
      "buyerState": {
        "type": "string",
        "enum": [
          "REQUESTED",
          "MORE_INFO_REQUESTED",
          "APPROVED",
          "REJECTED",
          "ROUTED",
          "RECEIVED",
          "INSPECTED",
          "REFUND_DECIDED",
          "EXCHANGE_DECIDED"
        ]
      },
      "actorId": {
        "type": "integer",
        "format": "int64"
      },
      "note": {
        "type": "string"
      },
      "correlationId": {
        "type": "string"
      }
    }
  },
  "ReturnCaseResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "rmaNumber": {
        "type": "string"
      },
      "buyerOrderId": {
        "type": "integer",
        "format": "int64"
      },
      "buyerId": {
        "type": "integer",
        "format": "int64"
      },
      "sellerOrderId": {
        "type": "integer",
        "format": "int64"
      },
      "sellerOrderItemId": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "skuId": {
        "type": "integer",
        "format": "int64"
      },
      "quantity": {
        "type": "integer",
        "format": "int32"
      },
      "currency": {
        "type": "string"
      },
      "requestedAmount": {
        "type": "number"
      },
      "reason": {
        "type": "string"
      },
      "contractReference": {
        "type": "string"
      },
      "state": {
        "type": "string",
        "enum": [
          "REQUESTED",
          "MORE_INFO_REQUESTED",
          "APPROVED",
          "REJECTED",
          "ROUTED",
          "RECEIVED",
          "INSPECTED",
          "REFUND_DECIDED",
          "EXCHANGE_DECIDED"
        ]
      },
      "buyerState": {
        "type": "string",
        "enum": [
          "REQUESTED",
          "MORE_INFO_REQUESTED",
          "APPROVED",
          "REJECTED",
          "ROUTED",
          "RECEIVED",
          "INSPECTED",
          "REFUND_DECIDED",
          "EXCHANGE_DECIDED"
        ]
      },
      "routeBranchId": {
        "type": "integer",
        "format": "int64"
      },
      "receiveIdempotencyKey": {
        "type": "string"
      },
      "inspectionOutcome": {
        "type": "string",
        "enum": [
          "PASS",
          "FAIL",
          "PARTIAL"
        ]
      },
      "inspectIdempotencyKey": {
        "type": "string"
      },
      "resolution": {
        "type": "string",
        "enum": [
          "REFUND",
          "EXCHANGE"
        ]
      },
      "resolutionIdempotencyKey": {
        "type": "string"
      },
      "correlationId": {
        "type": "string"
      }
    }
  },
  "ReturnDecisionRequest": {
    "required": [
      "correlationId",
      "idempotencyKey",
      "resolution"
    ],
    "type": "object",
    "properties": {
      "idempotencyKey": {
        "maxLength": 80,
        "minLength": 8,
        "type": "string"
      },
      "resolution": {
        "type": "string",
        "enum": [
          "REFUND",
          "EXCHANGE"
        ]
      },
      "correlationId": {
        "maxLength": 80,
        "minLength": 4,
        "type": "string"
      }
    }
  },
  "ReturnInspectRequest": {
    "required": [
      "correlationId",
      "idempotencyKey",
      "outcome"
    ],
    "type": "object",
    "properties": {
      "idempotencyKey": {
        "maxLength": 80,
        "minLength": 8,
        "type": "string"
      },
      "outcome": {
        "type": "string",
        "enum": [
          "PASS",
          "FAIL",
          "PARTIAL"
        ]
      },
      "note": {
        "maxLength": 300,
        "minLength": 0,
        "type": "string"
      },
      "correlationId": {
        "maxLength": 80,
        "minLength": 4,
        "type": "string"
      }
    }
  },
  "ReturnReceiveRequest": {
    "required": [
      "correlationId",
      "idempotencyKey"
    ],
    "type": "object",
    "properties": {
      "idempotencyKey": {
        "maxLength": 80,
        "minLength": 8,
        "type": "string"
      },
      "correlationId": {
        "maxLength": 80,
        "minLength": 4,
        "type": "string"
      }
    }
  },
  "ReturnReviewRequest": {
    "required": [
      "action",
      "correlationId"
    ],
    "type": "object",
    "properties": {
      "action": {
        "type": "string",
        "enum": [
          "APPROVE",
          "REJECT",
          "REQUEST_MORE_INFO"
        ]
      },
      "note": {
        "maxLength": 300,
        "minLength": 0,
        "type": "string"
      },
      "correlationId": {
        "maxLength": 80,
        "minLength": 4,
        "type": "string"
      }
    }
  },
  "ReturnRouteRequest": {
    "required": [
      "branchId",
      "correlationId"
    ],
    "type": "object",
    "properties": {
      "branchId": {
        "type": "integer",
        "format": "int64"
      },
      "correlationId": {
        "maxLength": 80,
        "minLength": 4,
        "type": "string"
      }
    }
  },
  "SellerAccountResponse": {
    "type": "object",
    "properties": {
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "email": {
        "type": "string"
      },
      "fullName": {
        "type": "string"
      },
      "phone": {
        "type": "string"
      },
      "role": {
        "type": "string",
        "enum": [
          "USER",
          "SELLER",
          "ADMIN"
        ]
      },
      "onboardingStatus": {
        "type": "string",
        "enum": [
          "DRAFT",
          "IN_PROGRESS",
          "SUBMITTED",
          "ACTION_REQUIRED",
          "APPROVED",
          "REJECTED"
        ]
      },
      "progressPercent": {
        "type": "integer",
        "format": "int32"
      }
    }
  },
  "SellerAccountRestrictionAppealRequest": {
    "required": [
      "body"
    ],
    "type": "object",
    "properties": {
      "body": {
        "type": "string"
      },
      "correlationId": {
        "type": "string"
      }
    }
  },
  "SellerAccountRestrictionAppealResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "restrictionId": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "bodyText": {
        "type": "string"
      },
      "communicationCaseId": {
        "type": "integer",
        "format": "int64"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "SellerAccountRestrictionResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "caseNumber": {
        "type": "string"
      },
      "status": {
        "type": "string",
        "enum": [
          "RESTRICTED",
          "SUSPENDED",
          "TERMINATED",
          "REACTIVATED"
        ]
      },
      "reasonCode": {
        "type": "string",
        "enum": [
          "POLICY_VIOLATION",
          "COUNTERFEIT",
          "SANCTIONS",
          "FRAUD",
          "NON_COMPLIANCE",
          "IP_INFRINGEMENT",
          "CHARGEBACK_ABUSE",
          "OTHER"
        ]
      },
      "reasonText": {
        "type": "string"
      },
      "evidenceRef": {
        "type": "string"
      },
      "existingOrdersPermitted": {
        "type": "boolean"
      },
      "listingAndNewCommerceBlocked": {
        "type": "boolean"
      },
      "payoutBlocked": {
        "type": "boolean"
      },
      "noticeTitle": {
        "type": "string"
      },
      "noticeBody": {
        "type": "string"
      },
      "noticeChannel": {
        "type": "string",
        "enum": [
          "EMAIL",
          "IN_APP",
          "REGISTERED_MAIL"
        ]
      },
      "noticeDeliveredAt": {
        "type": "string",
        "format": "date-time"
      },
      "noticeDeliveryEvidenceRef": {
        "type": "string"
      },
      "noticeDeliveryEvidenceSha256": {
        "type": "string"
      },
      "createdByAdminId": {
        "type": "integer",
        "format": "int64"
      },
      "correlationId": {
        "type": "string"
      },
      "reactivatedAt": {
        "type": "string",
        "format": "date-time"
      },
      "reactivatedByAdminId": {
        "type": "integer",
        "format": "int64"
      },
      "reactivationReason": {
        "type": "string"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      },
      "updatedAt": {
        "type": "string",
        "format": "date-time"
      },
      "appeal": {
        "$ref": "#/components/schemas/SellerAccountRestrictionAppealResponse"
      },
      "timeline": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/SellerAccountRestrictionTimelineResponse"
        }
      }
    }
  },
  "SellerAccountRestrictionTimelineResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "eventType": {
        "type": "string",
        "enum": [
          "ENFORCED",
          "NOTICE_DELIVERED",
          "APPEAL_SUBMITTED",
          "REACTIVATED"
        ]
      },
      "actorId": {
        "type": "integer",
        "format": "int64"
      },
      "actorRole": {
        "type": "string",
        "enum": [
          "SELLER",
          "ADMIN",
          "SYSTEM"
        ]
      },
      "note": {
        "type": "string"
      },
      "correlationId": {
        "type": "string"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "SellerAgreementAcceptRequest": {
    "type": "object",
    "properties": {
      "ipAddress": {
        "maxLength": 64,
        "minLength": 0,
        "type": "string"
      },
      "userAgent": {
        "maxLength": 300,
        "minLength": 0,
        "type": "string"
      }
    }
  },
  "SellerAgreementAcceptanceResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "agreementVersionId": {
        "type": "integer",
        "format": "int64"
      },
      "versionCode": {
        "type": "string"
      },
      "contentSha256": {
        "type": "string"
      },
      "acceptedAt": {
        "type": "string",
        "format": "date-time"
      },
      "acceptedByActorId": {
        "type": "integer",
        "format": "int64"
      },
      "ipAddress": {
        "type": "string"
      },
      "currentAccepted": {
        "type": "boolean"
      },
      "version": {
        "$ref": "#/components/schemas/SellerAgreementVersionResponse"
      }
    }
  },
  "SellerAgreementCurrentResponse": {
    "type": "object",
    "properties": {
      "currentPublished": {
        "$ref": "#/components/schemas/SellerAgreementVersionResponse"
      },
      "accepted": {
        "$ref": "#/components/schemas/SellerAgreementAcceptanceResponse"
      },
      "pendingAdverse": {
        "$ref": "#/components/schemas/SellerAgreementVersionResponse"
      }
    }
  },
  "SellerAgreementDataAccessDto": {
    "required": [
      "accessRole",
      "dataCategory",
      "purpose"
    ],
    "type": "object",
    "properties": {
      "purpose": {
        "type": "string",
        "enum": [
          "MARKETPLACE_OPERATION",
          "SETTLEMENT",
          "COMPLIANCE",
          "SUPPORT"
        ]
      },
      "dataCategory": {
        "type": "string",
        "enum": [
          "IDENTITY",
          "FINANCIAL",
          "CATALOG",
          "ORDER",
          "COMMUNICATION"
        ]
      },
      "retentionDays": {
        "minimum": 0,
        "type": "integer",
        "format": "int32"
      },
      "accessRole": {
        "type": "string",
        "enum": [
          "CONTROLLER",
          "PROCESSOR"
        ]
      },
      "crossBorderAllowed": {
        "type": "boolean"
      }
    }
  },
  "SellerAgreementFeeScheduleDto": {
    "required": [
      "commissionRate",
      "currency",
      "listingFeeAmount",
      "paymentFeeRate",
      "taxCategory"
    ],
    "type": "object",
    "properties": {
      "taxCategory": {
        "type": "string",
        "enum": [
          "GENERAL",
          "JEWELRY",
          "JEWELRY_TRADE",
          "GOLD"
        ]
      },
      "commissionRate": {
        "minimum": 0,
        "exclusiveMinimum": false,
        "type": "number"
      },
      "paymentFeeRate": {
        "minimum": 0,
        "exclusiveMinimum": false,
        "type": "number"
      },
      "listingFeeAmount": {
        "minimum": 0,
        "exclusiveMinimum": false,
        "type": "number"
      },
      "currency": {
        "maxLength": 3,
        "minLength": 3,
        "type": "string"
      }
    }
  },
  "SellerAgreementNoticeResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "agreementVersionId": {
        "type": "integer",
        "format": "int64"
      },
      "previousVersionId": {
        "type": "integer",
        "format": "int64"
      },
      "noticeAt": {
        "type": "string",
        "format": "date-time"
      },
      "effectiveFrom": {
        "type": "string",
        "format": "date"
      },
      "noticeChannel": {
        "type": "string",
        "enum": [
          "EMAIL",
          "IN_APP",
          "REGISTERED_MAIL"
        ]
      },
      "noticeEvidenceRef": {
        "type": "string"
      },
      "noticeEvidenceSha256": {
        "type": "string"
      }
    }
  },
  "SellerAgreementPayoutTermsDto": {
    "required": [
      "currency",
      "minimumPayoutAmount",
      "settlementMode"
    ],
    "type": "object",
    "properties": {
      "payoutCycleDays": {
        "minimum": 0,
        "type": "integer",
        "format": "int32"
      },
      "holdDays": {
        "minimum": 0,
        "type": "integer",
        "format": "int32"
      },
      "minimumPayoutAmount": {
        "minimum": 0,
        "exclusiveMinimum": false,
        "type": "number"
      },
      "currency": {
        "maxLength": 3,
        "minLength": 3,
        "type": "string"
      },
      "settlementMode": {
        "type": "string",
        "enum": [
          "AUTOMATED",
          "MANUAL"
        ]
      }
    }
  },
  "SellerAgreementRankingParameterDto": {
    "required": [
      "parameterCode",
      "parameterValue"
    ],
    "type": "object",
    "properties": {
      "parameterCode": {
        "type": "string",
        "enum": [
          "PRICE_WEIGHT",
          "DELIVERY_TIME_WEIGHT",
          "QUALITY_SCORE_WEIGHT",
          "FULFILLMENT_RATE_WEIGHT"
        ]
      },
      "parameterValue": {
        "minimum": 0,
        "exclusiveMinimum": false,
        "type": "number"
      },
      "description": {
        "maxLength": 300,
        "minLength": 0,
        "type": "string"
      }
    }
  },
  "SellerAgreementVersionResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "versionCode": {
        "type": "string"
      },
      "status": {
        "type": "string",
        "enum": [
          "DRAFT",
          "PUBLISHED",
          "SUPERSEDED"
        ]
      },
      "current": {
        "type": "boolean"
      },
      "title": {
        "type": "string"
      },
      "bodyText": {
        "type": "string"
      },
      "legalSourceRef": {
        "type": "string"
      },
      "effectiveFrom": {
        "type": "string",
        "format": "date"
      },
      "contentSha256": {
        "type": "string"
      },
      "adverseChange": {
        "type": "boolean"
      },
      "previousVersionId": {
        "type": "integer",
        "format": "int64"
      },
      "publishedAt": {
        "type": "string",
        "format": "date-time"
      },
      "feeSchedules": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/SellerAgreementFeeScheduleDto"
        }
      },
      "rankingParameters": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/SellerAgreementRankingParameterDto"
        }
      },
      "payoutTerms": {
        "$ref": "#/components/schemas/SellerAgreementPayoutTermsDto"
      },
      "dataAccess": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/SellerAgreementDataAccessDto"
        }
      },
      "adverseNotice": {
        "$ref": "#/components/schemas/SellerAgreementNoticeResponse"
      }
    }
  },
  "SellerBalanceResponse": {
    "type": "object",
    "properties": {
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "currency": {
        "type": "string"
      },
      "sellerPayable": {
        "type": "number"
      },
      "payoutInTransit": {
        "type": "number"
      },
      "commercialTax": {
        "type": "number"
      },
      "withholdingTax": {
        "type": "number"
      },
      "platformCommission": {
        "type": "number"
      },
      "buyerClearing": {
        "type": "number"
      },
      "cash": {
        "type": "number"
      },
      "paymentFee": {
        "type": "number"
      },
      "shippingAdjustment": {
        "type": "number"
      },
      "fundsHold": {
        "type": "number"
      }
    }
  },
  "SellerCommunicationAcknowledgeRequest": {
    "type": "object",
    "properties": {
      "ipAddress": {
        "maxLength": 64,
        "minLength": 0,
        "type": "string"
      },
      "userAgent": {
        "maxLength": 300,
        "minLength": 0,
        "type": "string"
      }
    }
  },
  "SellerCommunicationAttachmentRequest": {
    "required": [
      "contentSha256",
      "fileName",
      "fileRef",
      "sizeBytes"
    ],
    "type": "object",
    "properties": {
      "fileRef": {
        "type": "string"
      },
      "fileName": {
        "type": "string"
      },
      "contentType": {
        "type": "string"
      },
      "contentSha256": {
        "type": "string"
      },
      "sizeBytes": {
        "type": "integer",
        "format": "int64"
      }
    }
  },
  "SellerCommunicationAttachmentResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "messageId": {
        "type": "integer",
        "format": "int64"
      },
      "fileRef": {
        "type": "string"
      },
      "fileName": {
        "type": "string"
      },
      "contentType": {
        "type": "string"
      },
      "contentSha256": {
        "type": "string"
      },
      "sizeBytes": {
        "type": "integer",
        "format": "int64"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "SellerCommunicationCaseResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "caseNumber": {
        "type": "string"
      },
      "channel": {
        "type": "string",
        "enum": [
          "SUPPORT_CASE",
          "APPLICATION",
          "APPEAL",
          "OFFICIAL_NOTICE",
          "AGREEMENT_NOTICE"
        ]
      },
      "status": {
        "type": "string",
        "enum": [
          "OPEN",
          "AWAITING_SELLER",
          "AWAITING_ADMIN",
          "ACK_REQUIRED",
          "ACKNOWLEDGED",
          "CLOSED"
        ]
      },
      "subject": {
        "type": "string"
      },
      "relatedType": {
        "type": "string",
        "enum": [
          "AGREEMENT_VERSION",
          "RESTRICTION",
          "ORDER",
          "LISTING",
          "PAYOUT",
          "OTHER"
        ]
      },
      "relatedId": {
        "type": "integer",
        "format": "int64"
      },
      "createdByRole": {
        "type": "string",
        "enum": [
          "SELLER",
          "ADMIN",
          "SYSTEM"
        ]
      },
      "createdByActorId": {
        "type": "integer",
        "format": "int64"
      },
      "correlationId": {
        "type": "string"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      },
      "updatedAt": {
        "type": "string",
        "format": "date-time"
      },
      "closedAt": {
        "type": "string",
        "format": "date-time"
      },
      "officialNotice": {
        "$ref": "#/components/schemas/SellerOfficialNoticeResponse"
      },
      "messages": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/SellerCommunicationMessageResponse"
        }
      },
      "timeline": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/SellerCommunicationTimelineEventResponse"
        }
      }
    }
  },
  "SellerCommunicationHistoryItemResponse": {
    "type": "object",
    "properties": {
      "source": {
        "type": "string"
      },
      "caseId": {
        "type": "integer",
        "format": "int64"
      },
      "caseNumber": {
        "type": "string"
      },
      "channel": {
        "type": "string",
        "enum": [
          "SUPPORT_CASE",
          "APPLICATION",
          "APPEAL",
          "OFFICIAL_NOTICE",
          "AGREEMENT_NOTICE"
        ]
      },
      "subject": {
        "type": "string"
      },
      "status": {
        "type": "string",
        "enum": [
          "OPEN",
          "AWAITING_SELLER",
          "AWAITING_ADMIN",
          "ACK_REQUIRED",
          "ACKNOWLEDGED",
          "CLOSED"
        ]
      },
      "acknowledgementRequired": {
        "type": "boolean"
      },
      "acknowledged": {
        "type": "boolean"
      },
      "relatedAgreementVersionId": {
        "type": "integer",
        "format": "int64"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      },
      "updatedAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "SellerCommunicationMessageRequest": {
    "required": [
      "body"
    ],
    "type": "object",
    "properties": {
      "body": {
        "type": "string"
      },
      "correlationId": {
        "type": "string"
      },
      "attachments": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/SellerCommunicationAttachmentRequest"
        }
      }
    }
  },
  "SellerCommunicationMessageResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "caseId": {
        "type": "integer",
        "format": "int64"
      },
      "actorRole": {
        "type": "string",
        "enum": [
          "SELLER",
          "ADMIN",
          "SYSTEM"
        ]
      },
      "actorId": {
        "type": "integer",
        "format": "int64"
      },
      "body": {
        "type": "string"
      },
      "correlationId": {
        "type": "string"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      },
      "attachments": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/SellerCommunicationAttachmentResponse"
        }
      }
    }
  },
  "SellerCommunicationOpenRequest": {
    "required": [
      "body",
      "channel",
      "subject"
    ],
    "type": "object",
    "properties": {
      "channel": {
        "type": "string",
        "enum": [
          "SUPPORT_CASE",
          "APPLICATION",
          "APPEAL",
          "OFFICIAL_NOTICE",
          "AGREEMENT_NOTICE"
        ]
      },
      "subject": {
        "type": "string"
      },
      "body": {
        "type": "string"
      },
      "relatedType": {
        "type": "string",
        "enum": [
          "AGREEMENT_VERSION",
          "RESTRICTION",
          "ORDER",
          "LISTING",
          "PAYOUT",
          "OTHER"
        ]
      },
      "relatedId": {
        "type": "integer",
        "format": "int64"
      },
      "correlationId": {
        "type": "string"
      },
      "attachments": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/SellerCommunicationAttachmentRequest"
        }
      }
    }
  },
  "SellerCommunicationTimelineEventResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "eventType": {
        "type": "string",
        "enum": [
          "OPENED",
          "MESSAGE_ADDED",
          "ATTACHMENT_ADDED",
          "NOTICE_ISSUED",
          "NOTICE_DELIVERED",
          "ACKNOWLEDGED",
          "STATUS_CHANGED",
          "CLOSED"
        ]
      },
      "actorRole": {
        "type": "string",
        "enum": [
          "SELLER",
          "ADMIN",
          "SYSTEM"
        ]
      },
      "actorId": {
        "type": "integer",
        "format": "int64"
      },
      "messageId": {
        "type": "integer",
        "format": "int64"
      },
      "noticeId": {
        "type": "integer",
        "format": "int64"
      },
      "note": {
        "type": "string"
      },
      "correlationId": {
        "type": "string"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "SellerFinanceRequest": {
    "required": [
      "accountHolder",
      "bankName",
      "iban"
    ],
    "type": "object",
    "properties": {
      "bankName": {
        "type": "string"
      },
      "iban": {
        "type": "string"
      },
      "accountHolder": {
        "type": "string"
      }
    }
  },
  "SellerFinanceResponse": {
    "type": "object",
    "properties": {
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "bankName": {
        "type": "string"
      },
      "iban": {
        "type": "string"
      },
      "accountHolder": {
        "type": "string"
      }
    }
  },
  "SellerLedgerStatementLineResponse": {
    "type": "object",
    "properties": {
      "ledgerEntryId": {
        "type": "integer",
        "format": "int64"
      },
      "journalId": {
        "type": "integer",
        "format": "int64"
      },
      "journalType": {
        "type": "string",
        "enum": [
          "SALE",
          "REFUND",
          "ADJUSTMENT",
          "PAYOUT_HOLD",
          "PAYOUT_SETTLEMENT",
          "PAYOUT_REVERSAL",
          "PAYMENT_FEE",
          "SHIPPING_ADJUSTMENT",
          "FUNDS_HOLD",
          "FUNDS_RELEASE"
        ]
      },
      "reference": {
        "type": "string"
      },
      "idempotencyKey": {
        "type": "string"
      },
      "lineNumber": {
        "type": "integer",
        "format": "int32"
      },
      "accountCode": {
        "type": "string",
        "enum": [
          "BUYER_CLEARING",
          "CASH",
          "SELLER_PAYABLE",
          "PAYOUT_IN_TRANSIT",
          "PLATFORM_COMMISSION",
          "COMMERCIAL_TAX",
          "WITHHOLDING_TAX",
          "ADJUSTMENT",
          "PAYMENT_FEE",
          "SHIPPING_ADJUSTMENT",
          "FUNDS_HOLD"
        ]
      },
      "side": {
        "type": "string",
        "enum": [
          "DEBIT",
          "CREDIT"
        ]
      },
      "amount": {
        "type": "number"
      },
      "postedAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "SellerLedgerStatementResponse": {
    "type": "object",
    "properties": {
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "currency": {
        "type": "string"
      },
      "balances": {
        "$ref": "#/components/schemas/SellerBalanceResponse"
      },
      "lines": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/SellerLedgerStatementLineResponse"
        }
      }
    }
  },
  "SellerListingResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "name": {
        "type": "string"
      },
      "description": {
        "type": "string"
      },
      "originalPrice": {
        "type": "number"
      },
      "subCategoryId": {
        "type": "integer",
        "format": "int64"
      },
      "categoryId": {
        "type": "integer",
        "format": "int64"
      },
      "brand": {
        "type": "string"
      },
      "gender": {
        "type": "string",
        "enum": [
          "MALE",
          "FEMALE",
          "UNISEX"
        ]
      },
      "jewellery": {
        "type": "boolean"
      },
      "moderationStatus": {
        "type": "string",
        "enum": [
          "NOT_SUBMITTED",
          "PENDING_REVIEW",
          "APPROVED",
          "REJECTED"
        ]
      },
      "publishStatus": {
        "type": "string",
        "enum": [
          "DRAFT",
          "PUBLISHED",
          "UNPUBLISHED"
        ]
      },
      "buyerVisible": {
        "type": "boolean"
      },
      "complianceStatus": {
        "type": "string",
        "enum": [
          "ACTIVE",
          "PENDING_REVIEW",
          "HOLD",
          "RECALL",
          "CORRECTIVE_ACTION",
          "CLEARED"
        ]
      },
      "variants": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/Variant"
        }
      },
      "skus": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/Sku"
        }
      },
      "media": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/Media"
        }
      },
      "jewelleryAttributes": {
        "$ref": "#/components/schemas/Jewellery"
      },
      "certificates": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/Certificate"
        }
      }
    }
  },
  "SellerOfficialNoticeResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "caseId": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "noticeType": {
        "type": "string",
        "enum": [
          "GENERAL",
          "AGREEMENT",
          "POLICY",
          "RESTRICTION",
          "COMPLIANCE",
          "PAYOUT"
        ]
      },
      "noticeChannel": {
        "type": "string",
        "enum": [
          "EMAIL",
          "IN_APP",
          "REGISTERED_MAIL"
        ]
      },
      "title": {
        "type": "string"
      },
      "body": {
        "type": "string"
      },
      "relatedAgreementVersionId": {
        "type": "integer",
        "format": "int64"
      },
      "acknowledgementRequired": {
        "type": "boolean"
      },
      "deliveredAt": {
        "type": "string",
        "format": "date-time"
      },
      "deliveryEvidenceRef": {
        "type": "string"
      },
      "deliveryEvidenceSha256": {
        "type": "string"
      },
      "acknowledgedAt": {
        "type": "string",
        "format": "date-time"
      },
      "acknowledgedByActorId": {
        "type": "integer",
        "format": "int64"
      },
      "ackIpAddress": {
        "type": "string"
      },
      "ackUserAgent": {
        "type": "string"
      },
      "createdByAdminId": {
        "type": "integer",
        "format": "int64"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "SellerOrderItemResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "skuId": {
        "type": "integer",
        "format": "int64"
      },
      "productId": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "quantity": {
        "type": "integer",
        "format": "int32"
      },
      "unitPrice": {
        "type": "number"
      },
      "lineGross": {
        "type": "number"
      },
      "taxCategory": {
        "type": "string",
        "enum": [
          "GENERAL",
          "JEWELRY",
          "JEWELRY_TRADE",
          "GOLD"
        ]
      }
    }
  },
  "SellerOtpIssueRequest": {
    "required": [
      "email"
    ],
    "type": "object",
    "properties": {
      "email": {
        "type": "string"
      }
    }
  },
  "SellerOtpVerifyRequest": {
    "required": [
      "email",
      "otp"
    ],
    "type": "object",
    "properties": {
      "email": {
        "type": "string"
      },
      "otp": {
        "type": "string"
      }
    }
  },
  "SellerOtpVerifyResponse": {
    "type": "object",
    "properties": {
      "resetToken": {
        "type": "string"
      }
    }
  },
  "SellerPasswordResetRequest": {
    "required": [
      "email",
      "newPassword",
      "resetToken"
    ],
    "type": "object",
    "properties": {
      "email": {
        "type": "string"
      },
      "resetToken": {
        "type": "string"
      },
      "newPassword": {
        "maxLength": 72,
        "minLength": 8,
        "type": "string"
      }
    }
  },
  "SellerProfileRequest": {
    "required": [
      "contactEmail",
      "displayName",
      "supportPhone"
    ],
    "type": "object",
    "properties": {
      "displayName": {
        "maxLength": 120,
        "minLength": 0,
        "type": "string"
      },
      "contactEmail": {
        "type": "string"
      },
      "supportPhone": {
        "type": "string"
      },
      "about": {
        "maxLength": 2000,
        "minLength": 0,
        "type": "string"
      }
    }
  },
  "SellerProfileResponse": {
    "type": "object",
    "properties": {
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "displayName": {
        "type": "string"
      },
      "contactEmail": {
        "type": "string"
      },
      "supportPhone": {
        "type": "string"
      },
      "about": {
        "type": "string"
      }
    }
  },
  "SellerStaffMembershipResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "organizationSellerId": {
        "type": "integer",
        "format": "int64"
      },
      "memberSellerId": {
        "type": "integer",
        "format": "int64"
      },
      "email": {
        "type": "string"
      },
      "role": {
        "type": "string",
        "enum": [
          "OWNER",
          "CATALOG",
          "ORDERS",
          "FINANCE",
          "VIEWER"
        ]
      },
      "status": {
        "type": "string",
        "enum": [
          "INVITED",
          "ACTIVE",
          "REMOVED",
          "DEACTIVATED"
        ]
      }
    }
  },
  "SellerTaxProfileRequest": {
    "required": [
      "jurisdiction",
      "taxStatus"
    ],
    "type": "object",
    "properties": {
      "jurisdiction": {
        "type": "string",
        "enum": [
          "AZERBAIJAN",
          "TURKEY",
          "FOREIGN"
        ]
      },
      "taxStatus": {
        "type": "string",
        "enum": [
          "PENDING_REVIEW",
          "VAT_REGISTERED",
          "WITHHOLDING_ELIGIBLE",
          "WITHHOLDING_EXEMPT"
        ]
      },
      "taxId": {
        "maxLength": 64,
        "minLength": 0,
        "type": "string"
      },
      "evidenceStorageRef": {
        "maxLength": 500,
        "minLength": 0,
        "type": "string"
      },
      "evidenceSha256": {
        "maxLength": 64,
        "minLength": 0,
        "type": "string"
      },
      "evidenceType": {
        "maxLength": 40,
        "minLength": 0,
        "type": "string"
      }
    }
  },
  "SellerTaxProfileResponse": {
    "type": "object",
    "properties": {
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "jurisdiction": {
        "type": "string",
        "enum": [
          "AZERBAIJAN",
          "TURKEY",
          "FOREIGN"
        ]
      },
      "taxStatus": {
        "type": "string",
        "enum": [
          "PENDING_REVIEW",
          "VAT_REGISTERED",
          "WITHHOLDING_ELIGIBLE",
          "WITHHOLDING_EXEMPT"
        ]
      },
      "taxId": {
        "type": "string"
      },
      "evidenceStorageRef": {
        "type": "string"
      },
      "evidenceSha256": {
        "type": "string"
      },
      "evidenceType": {
        "type": "string"
      },
      "evidencePresent": {
        "type": "boolean"
      },
      "legalConfirmed": {
        "type": "boolean"
      },
      "accountingConfirmed": {
        "type": "boolean"
      },
      "updatedAt": {
        "type": "string",
        "format": "date-time"
      },
      "confirmations": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/TaxPolicyConfirmationResponse"
        }
      }
    }
  },
  "ShipFulfillmentRequest": {
    "type": "object",
    "properties": {
      "carrierName": {
        "maxLength": 80,
        "minLength": 2,
        "type": "string"
      },
      "trackingNumber": {
        "maxLength": 80,
        "minLength": 4,
        "type": "string"
      }
    }
  },
  "Sku": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "productId": {
        "type": "integer",
        "format": "int64"
      },
      "variantId": {
        "type": "integer",
        "format": "int64"
      },
      "skuCode": {
        "type": "string"
      },
      "color": {
        "type": "string"
      },
      "sizeLabel": {
        "type": "string"
      },
      "stockOnHand": {
        "type": "integer",
        "format": "int32"
      },
      "unitPrice": {
        "type": "number"
      },
      "active": {
        "type": "boolean"
      }
    }
  },
  "SkuResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "productId": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "skuCode": {
        "type": "string"
      },
      "color": {
        "type": "string"
      },
      "size": {
        "type": "string"
      },
      "stockOnHand": {
        "type": "integer",
        "format": "int32"
      },
      "reservedQuantity": {
        "type": "integer",
        "format": "int32"
      },
      "availableQuantity": {
        "type": "integer",
        "format": "int32"
      },
      "unitPrice": {
        "type": "number"
      }
    }
  },
  "StoreProfileOwnerResponse": {
    "type": "object",
    "properties": {
      "slug": {
        "type": "string"
      },
      "logoUrl": {
        "type": "string"
      },
      "bannerUrl": {
        "type": "string"
      },
      "story": {
        "type": "string"
      },
      "published": {
        "type": "boolean"
      },
      "legalDisclosure": {
        "$ref": "#/components/schemas/PublicLegalDisclosure"
      }
    }
  },
  "StorePublicProfileRequest": {
    "required": [
      "slug"
    ],
    "type": "object",
    "properties": {
      "slug": {
        "maxLength": 48,
        "minLength": 3,
        "type": "string"
      },
      "logoUrl": {
        "type": "string"
      },
      "bannerUrl": {
        "type": "string"
      },
      "story": {
        "maxLength": 2000,
        "minLength": 0,
        "type": "string"
      }
    }
  },
  "StorePublicProfileResponse": {
    "type": "object",
    "properties": {
      "slug": {
        "type": "string"
      },
      "logoUrl": {
        "type": "string"
      },
      "bannerUrl": {
        "type": "string"
      },
      "story": {
        "type": "string"
      },
      "legalDisclosure": {
        "$ref": "#/components/schemas/PublicLegalDisclosure"
      }
    }
  },
  "TaxPolicyConfirmationResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "policyId": {
        "type": "integer",
        "format": "int64"
      },
      "policyCode": {
        "type": "string"
      },
      "kind": {
        "type": "string",
        "enum": [
          "LEGAL",
          "ACCOUNTING"
        ]
      },
      "status": {
        "type": "string",
        "enum": [
          "PENDING",
          "CONFIRMED",
          "REVOKED"
        ]
      },
      "signer": {
        "type": "string"
      },
      "note": {
        "type": "string"
      },
      "confirmedAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "UpdateListingRequest": {
    "required": [
      "description",
      "name",
      "originalPrice"
    ],
    "type": "object",
    "properties": {
      "name": {
        "type": "string"
      },
      "description": {
        "type": "string"
      },
      "originalPrice": {
        "type": "number"
      },
      "subCategoryId": {
        "type": "integer",
        "format": "int64"
      },
      "categoryId": {
        "type": "integer",
        "format": "int64"
      },
      "brand": {
        "type": "string"
      },
      "gender": {
        "type": "string",
        "enum": [
          "MALE",
          "FEMALE",
          "UNISEX"
        ]
      },
      "jewellery": {
        "type": "boolean"
      }
    }
  },
  "Variant": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "productId": {
        "type": "integer",
        "format": "int64"
      },
      "name": {
        "type": "string"
      },
      "color": {
        "type": "string"
      },
      "sizeLabel": {
        "type": "string"
      }
    }
  },
  "VendorPayoutStatementResponse": {
    "type": "object",
    "properties": {
      "payoutId": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "amount": {
        "type": "number"
      },
      "currency": {
        "type": "string"
      },
      "status": {
        "type": "string",
        "enum": [
          "PENDING",
          "PROCESSING",
          "COMPLETED",
          "FAILED",
          "BLOCKED",
          "OVERDUE"
        ]
      },
      "bankName": {
        "type": "string"
      },
      "maskedIban": {
        "type": "string"
      },
      "lifecycle": {
        "type": "string"
      },
      "dueAt": {
        "type": "string",
        "format": "date-time"
      },
      "gross": {
        "type": "number"
      },
      "commercialTax": {
        "type": "number"
      },
      "commission": {
        "type": "number"
      },
      "withholding": {
        "type": "number"
      },
      "net": {
        "type": "number"
      },
      "ledgerNet": {
        "type": "number"
      },
      "discrepancy": {
        "type": "number"
      },
      "blockReason": {
        "type": "string"
      },
      "overdueReason": {
        "type": "string"
      },
      "recoveryPath": {
        "type": "string",
        "enum": [
          "VERIFY_DESTINATION",
          "SIGN_PSP_GATE",
          "RETRY_PSP",
          "RELEASE_SHIPMENT_HOLD",
          "REPLACE_DESTINATION"
        ]
      },
      "pspGateDecisionId": {
        "type": "integer",
        "format": "int64"
      },
      "ledgerMatched": {
        "type": "boolean"
      }
    }
  },
  "WithholdingDeductionAuditResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "journalId": {
        "type": "integer",
        "format": "int64"
      },
      "sellerId": {
        "type": "integer",
        "format": "int64"
      },
      "policyId": {
        "type": "integer",
        "format": "int64"
      },
      "policyCode": {
        "type": "string"
      },
      "taxCategory": {
        "type": "string",
        "enum": [
          "GENERAL",
          "JEWELRY",
          "JEWELRY_TRADE",
          "GOLD"
        ]
      },
      "jurisdiction": {
        "type": "string",
        "enum": [
          "AZERBAIJAN",
          "TURKEY",
          "FOREIGN"
        ]
      },
      "withholdingRate": {
        "type": "number"
      },
      "withholdingBase": {
        "type": "number"
      },
      "withholdingAmount": {
        "type": "number"
      },
      "applied": {
        "type": "boolean"
      },
      "enforceable": {
        "type": "boolean"
      },
      "legalConfirmed": {
        "type": "boolean"
      },
      "accountingConfirmed": {
        "type": "boolean"
      },
      "reason": {
        "type": "string"
      },
      "occurredAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "WithholdingPolicyResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int64"
      },
      "code": {
        "type": "string"
      },
      "jurisdiction": {
        "type": "string",
        "enum": [
          "AZERBAIJAN",
          "TURKEY",
          "FOREIGN"
        ]
      },
      "taxCategory": {
        "type": "string",
        "enum": [
          "GENERAL",
          "JEWELRY",
          "JEWELRY_TRADE",
          "GOLD"
        ]
      },
      "withholdingRate": {
        "type": "number"
      },
      "baseType": {
        "type": "string",
        "enum": [
          "VAT_EXCLUDED_NET_AFTER_COMMISSION"
        ]
      },
      "confirmationRequired": {
        "type": "boolean"
      },
      "effectiveFrom": {
        "type": "string",
        "format": "date"
      },
      "effectiveTo": {
        "type": "string",
        "format": "date"
      },
      "legalSourceRef": {
        "type": "string"
      }
    }
  }
}
