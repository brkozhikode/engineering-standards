package fixtures.bad.arch05_transaction_in_api.api;

import org.springframework.transaction.annotation.Transactional;

class Bad {
  @Transactional
  void save() {}
}
