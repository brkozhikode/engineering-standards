package fixtures.bad.java03_print_stack_trace.api;

class Bad {
  void run(Exception e) {
    e.printStackTrace();
  }
}
